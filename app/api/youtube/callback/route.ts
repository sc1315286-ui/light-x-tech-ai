import { NextRequest, NextResponse } from "next/server";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import {
  createCipheriv,
  randomBytes,
  timingSafeEqual
} from "crypto";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function encryptToken(token: string, key: Buffer) {
  const iv = randomBytes(12);

  const cipher = createCipheriv("aes-256-gcm", key, iv);

  const encrypted = Buffer.concat([
    cipher.update(token, "utf8"),
    cipher.final()
  ]);

  const tag = cipher.getAuthTag();

  return [
    iv.toString("hex"),
    tag.toString("hex"),
    encrypted.toString("hex")
  ].join(":");
}

function errorRedirect(request: NextRequest, message: string) {
  const response = NextResponse.redirect(
    new URL(
      `/?youtube_error=${encodeURIComponent(message)}`,
      request.url
    )
  );

  response.cookies.delete("youtube_oauth_state");
  response.cookies.delete("youtube_code_verifier");

  return response;
}

export async function GET(request: NextRequest) {
  try {
    const clientId = process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
    const ownerEmail = process.env.OWNER_EMAIL?.trim().toLowerCase();

    const supabaseUrl = process.env.SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const encryptionKeyHex = process.env.TOKEN_ENCRYPTION_KEY;

    if (
      !clientId ||
      !clientSecret ||
      !ownerEmail ||
      !supabaseUrl ||
      !serviceKey ||
      !encryptionKeyHex
    ) {
      return errorRedirect(request, "Server configuration incomplete");
    }

    if (!/^[a-fA-F0-9]{64}$/.test(encryptionKeyHex)) {
      return errorRedirect(request, "Invalid encryption key configuration");
    }

    const encryptionKey = Buffer.from(encryptionKeyHex, "hex");

    if (encryptionKey.length !== 32) {
      return errorRedirect(request, "Invalid encryption key");
    }

    // Verify logged-in owner
    const supabase = await createClient();

    const {
      data: { user },
      error: authError
    } = await supabase.auth.getUser();

    if (
      authError ||
      !user?.email ||
      user.email.trim().toLowerCase() !== ownerEmail
    ) {
      return NextResponse.redirect(
        new URL("/login", request.url)
      );
    }

    // OAuth parameters
    const code = request.nextUrl.searchParams.get("code");
    const returnedState = request.nextUrl.searchParams.get("state");
    const googleError = request.nextUrl.searchParams.get("error");

    if (googleError) {
      return errorRedirect(request, "Google authorization was cancelled");
    }

    const savedState =
      request.cookies.get("youtube_oauth_state")?.value;

    const codeVerifier =
      request.cookies.get("youtube_code_verifier")?.value;

    if (!code || !returnedState || !savedState || !codeVerifier) {
      return errorRedirect(
        request,
        "OAuth session expired. Please try again."
      );
    }

    const received = Buffer.from(returnedState);
    const expected = Buffer.from(savedState);

    if (
      received.length !== expected.length ||
      !timingSafeEqual(received, expected)
    ) {
      return errorRedirect(
        request,
        "OAuth state verification failed"
      );
    }

    // Exchange authorization code
    const redirectUri =
      `${request.nextUrl.origin}/api/youtube/callback`;

    const tokenResponse = await fetch(
      "https://oauth2.googleapis.com/token",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded"
        },
        body: new URLSearchParams({
          code,
          client_id: clientId,
          client_secret: clientSecret,
          redirect_uri: redirectUri,
          grant_type: "authorization_code",
          code_verifier: codeVerifier
        }),
        cache: "no-store"
      }
    );

    if (!tokenResponse.ok) {
      return errorRedirect(
        request,
        "Google token exchange failed"
      );
    }

    const tokens = await tokenResponse.json();

    if (!tokens.access_token) {
      return errorRedirect(
        request,
        "Google access token missing"
      );
    }

    // Verify upload permission
    const grantedScopes = (
      typeof tokens.scope === "string"
        ? tokens.scope.split(" ")
        : []
    ).filter(Boolean);

    const uploadScope =
      "https://www.googleapis.com/auth/youtube.upload";

    if (!grantedScopes.includes(uploadScope)) {
      return errorRedirect(
        request,
        "YouTube upload permission missing. Reconnect YouTube and grant upload access."
      );
    }

    // Get YouTube channel
    const channelResponse = await fetch(
      "https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true",
      {
        headers: {
          Authorization: `Bearer ${tokens.access_token}`
        },
        cache: "no-store"
      }
    );

    if (!channelResponse.ok) {
      return errorRedirect(
        request,
        "Unable to read YouTube channel"
      );
    }

    const channelData = await channelResponse.json();
    const channel = channelData.items?.[0];

    if (!channel?.id) {
      return errorRedirect(
        request,
        "No YouTube channel found"
      );
    }

    // Supabase admin client
    const admin = createSupabaseClient(
      supabaseUrl,
      serviceKey,
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false
        }
      }
    );

    // Find existing connection for this channel
    const { data: existing, error: findError } = await admin
      .from("youtube_connections")
      .select("id, refresh_token_encrypted, scopes")
      .eq("provider", "google")
      .eq("channel_id", channel.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (findError) {
      console.error("YouTube connection lookup error:", findError);

      return errorRedirect(
        request,
        "Could not check existing YouTube connection"
      );
    }

    // Preserve old refresh token if Google doesn't send a new one
    const encryptedRefreshToken = tokens.refresh_token
      ? encryptToken(tokens.refresh_token, encryptionKey)
      : existing?.refresh_token_encrypted ?? null;

    if (!encryptedRefreshToken) {
      return errorRedirect(
        request,
        "Google did not provide a refresh token. Please reconnect with consent."
      );
    }

    const connectionData = {
      channel_id: channel.id,
      channel_title:
        channel.snippet?.title ?? "YouTube Channel",
      provider: "google",
      access_token_encrypted: encryptToken(
        tokens.access_token,
        encryptionKey
      ),
      refresh_token_encrypted: encryptedRefreshToken,
      token_expires_at: new Date(
        Date.now() + (tokens.expires_in ?? 3600) * 1000
      ).toISOString(),
      scopes: grantedScopes.length
        ? grantedScopes
        : existing?.scopes ?? []
    };

    let databaseError;

    if (existing?.id) {
      const result = await admin
        .from("youtube_connections")
        .update(connectionData)
        .eq("id", existing.id);

      databaseError = result.error;
    } else {
      const result = await admin
        .from("youtube_connections")
        .insert(connectionData);

      databaseError = result.error;
    }

    if (databaseError) {
      console.error(
        "YouTube database error:",
        databaseError
      );

      return errorRedirect(
        request,
        "Could not save YouTube connection"
      );
    }

    // Success
    const response = NextResponse.redirect(
      new URL("/?youtube=connected", request.url)
    );

    response.cookies.delete("youtube_oauth_state");
    response.cookies.delete("youtube_code_verifier");

    return response;

  } catch (error) {
    console.error("YouTube callback error:", error);

    return errorRedirect(
      request,
      "YouTube connection failed. Please try again."
    );
  }
}
