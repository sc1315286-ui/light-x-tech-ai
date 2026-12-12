import { NextRequest, NextResponse } from "next/server";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { createDecipheriv, createCipheriv, randomBytes } from "crypto";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_FILE_SIZE = 4 * 1024 * 1024;

function decryptToken(value: string, key: Buffer) {
  const [iv, tag, encrypted] = value.split(":");

  const decipher = createDecipheriv(
    "aes-256-gcm",
    key,
    Buffer.from(iv, "hex")
  );

  decipher.setAuthTag(Buffer.from(tag, "hex"));

  return Buffer.concat([
    decipher.update(Buffer.from(encrypted, "hex")),
    decipher.final()
  ]).toString("utf8");
}

function encryptToken(token: string, key: Buffer) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);

  const encrypted = Buffer.concat([
    cipher.update(token, "utf8"),
    cipher.final()
  ]);

  return [
    iv.toString("hex"),
    cipher.getAuthTag().toString("hex"),
    encrypted.toString("hex")
  ].join(":");
}

function fail(message: string, status = 400) {
  return NextResponse.json(
    { success: false, error: message },
    { status }
  );
}

export async function POST(request: NextRequest) {
  try {
    const ownerEmail = process.env.OWNER_EMAIL?.trim().toLowerCase();
    const clientId = process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
    const supabaseUrl = process.env.SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const keyHex = process.env.TOKEN_ENCRYPTION_KEY;

    if (
      !ownerEmail ||
      !clientId ||
      !clientSecret ||
      !supabaseUrl ||
      !serviceKey ||
      !keyHex ||
      !/^[a-fA-F0-9]{64}$/.test(keyHex)
    ) {
      return fail("Server configuration incomplete", 500);
    }

    const key = Buffer.from(keyHex, "hex");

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
      return fail("Unauthorized", 401);
    }

    const form = await request.formData();

    const file = form.get("file");
    const uploadUrl = form.get("uploadUrl");

    if (!(file instanceof File)) {
      return fail("Video file missing");
    }

    if (typeof uploadUrl !== "string") {
      return fail("Upload session missing");
    }

    // Validate Google upload session URL
    let parsedUrl: URL;

    try {
      parsedUrl = new URL(uploadUrl);
    } catch {
      return fail("Invalid upload URL");
    }

    if (
      parsedUrl.protocol !== "https:" ||
      parsedUrl.hostname !== "www.googleapis.com" ||
      parsedUrl.pathname !== "/upload/youtube/v3/videos" ||
      !parsedUrl.searchParams.has("upload_id")
    ) {
      return fail("Invalid Google upload session");
    }

    if (file.size <= 0 || file.size > MAX_FILE_SIZE) {
      return fail("For this test, file must be under 4 MB");
    }

    if (!/^video\/[a-zA-Z0-9.+-]+$/.test(file.type)) {
      return fail("Invalid video format");
    }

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

    const { data: connection, error: dbError } = await admin
      .from("youtube_connections")
      .select("*")
      .eq("provider", "google")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (dbError || !connection) {
      return fail("YouTube connection not found", 404);
    }

    const scopes: string[] = connection.scopes ?? [];

    if (
      !scopes.includes(
        "https://www.googleapis.com/auth/youtube.upload"
      )
    ) {
      return fail("YouTube upload permission missing", 403);
    }

    let accessToken = decryptToken(
      connection.access_token_encrypted,
      key
    );

    const expiresAt = new Date(
      connection.token_expires_at
    ).getTime();

    if (!expiresAt || expiresAt <= Date.now() + 60000) {
      if (!connection.refresh_token_encrypted) {
        return fail("YouTube reconnection required", 401);
      }

      const refreshToken = decryptToken(
        connection.refresh_token_encrypted,
        key
      );

      const refreshResponse = await fetch(
        "https://oauth2.googleapis.com/token",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/x-www-form-urlencoded"
          },
          body: new URLSearchParams({
            client_id: clientId,
            client_secret: clientSecret,
            refresh_token: refreshToken,
            grant_type: "refresh_token"
          }),
          cache: "no-store"
        }
      );

      const refreshed = await refreshResponse.json();

      if (!refreshResponse.ok || !refreshed.access_token) {
        return fail("YouTube authorization expired", 401);
      }

      accessToken = refreshed.access_token;

      const { error: updateError } = await admin
        .from("youtube_connections")
        .update({
          access_token_encrypted: encryptToken(accessToken, key),
          token_expires_at: new Date(
            Date.now() + (refreshed.expires_in ?? 3600) * 1000
          ).toISOString()
        })
        .eq("id", connection.id);

      if (updateError) {
        return fail("Token update failed", 500);
      }
    }

    const videoBytes = await file.arrayBuffer();

    const googleResponse = await fetch(parsedUrl.toString(), {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": file.type,
        "Content-Length": String(file.size)
      },
      body: videoBytes,
      cache: "no-store"
    });

    const responseText = await googleResponse.text();

    let result: any;

    try {
      result = JSON.parse(responseText);
    } catch {
      result = {};
    }

    if (
      googleResponse.status !== 200 &&
      googleResponse.status !== 201
    ) {
      console.error(
        "Google upload failed:",
        googleResponse.status,
        responseText.slice(0, 1000)
      );

      return fail(
        result.error?.message ||
          `YouTube upload failed: ${googleResponse.status}`,
        502
      );
    }

    return NextResponse.json(
      {
        success: true,
        videoId: result.id,
        videoUrl: result.id
          ? `https://www.youtube.com/watch?v=${result.id}`
          : null
      },
      {
        headers: {
          "Cache-Control": "no-store"
        }
      }
    );

  } catch (error) {
    console.error("Upload proxy error:", error);

    return fail("Server upload failed", 500);
  }
}
