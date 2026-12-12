import { NextRequest, NextResponse } from "next/server";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import {
  createDecipheriv,
  createCipheriv,
  randomBytes
} from "crypto";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function decryptToken(value: string, key: Buffer) {
  const [ivHex, tagHex, encryptedHex] = value.split(":");

  if (!ivHex || !tagHex || !encryptedHex) {
    throw new Error("Invalid encrypted token");
  }

  const decipher = createDecipheriv(
    "aes-256-gcm",
    key,
    Buffer.from(ivHex, "hex")
  );

  decipher.setAuthTag(Buffer.from(tagHex, "hex"));

  return Buffer.concat([
    decipher.update(Buffer.from(encryptedHex, "hex")),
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

function responseError(message: string, status = 400) {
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
    const encryptionKeyHex = process.env.TOKEN_ENCRYPTION_KEY;

    if (
      !ownerEmail ||
      !clientId ||
      !clientSecret ||
      !supabaseUrl ||
      !serviceKey ||
      !encryptionKeyHex ||
      !/^[a-fA-F0-9]{64}$/.test(encryptionKeyHex)
    ) {
      return responseError("Server configuration incomplete", 500);
    }

    const key = Buffer.from(encryptionKeyHex, "hex");

    // Verify owner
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
      return responseError("Unauthorized", 401);
    }

    // Validate request
    const body = await request.json();

    const title = String(body.title ?? "").trim();
    const description = String(body.description ?? "");
    const tags = Array.isArray(body.tags)
      ? body.tags.map((tag: unknown) => String(tag).trim()).filter(Boolean)
      : [];

    const fileSize = Number(body.fileSize);
    const mimeType = String(body.mimeType ?? "");

    if (!title || title.length > 100) {
      return responseError("Title must be between 1 and 100 characters");
    }

    if (description.length > 5000) {
      return responseError("Description is too long");
    }

    if (tags.length > 30 || tags.some((tag: string) => tag.length > 100)) {
      return responseError("Invalid video tags");
    }

    if (
      !Number.isSafeInteger(fileSize) ||
      fileSize <= 0 ||
      fileSize > 256 * 1024 * 1024 * 1024
    ) {
      return responseError("Invalid video file size");
    }

    if (!/^video\/[a-zA-Z0-9.+-]+$/.test(mimeType)) {
      return responseError("Only video files are supported");
    }

    // Supabase admin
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
      return responseError("YouTube channel is not connected", 400);
    }

    const scopes: string[] = connection.scopes ?? [];

    if (!scopes.includes("https://www.googleapis.com/auth/youtube.upload")) {
      return responseError("YouTube upload permission is missing", 403);
    }

    let accessToken = decryptToken(
      connection.access_token_encrypted,
      key
    );

    // Refresh expired access token
    const expiresAt = new Date(connection.token_expires_at).getTime();

    if (!expiresAt || expiresAt <= Date.now() + 60000) {
      if (!connection.refresh_token_encrypted) {
        return responseError("YouTube reconnection required", 401);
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
        console.error("YouTube token refresh failed");
        return responseError("YouTube authorization expired", 401);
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
        return responseError("Could not update YouTube token", 500);
      }
    }

    // Prepare video metadata
    const metadata = {
      snippet: {
        title,
        description,
        tags,
        categoryId: "28"
      },
      status: {
        privacyStatus: "private",
        selfDeclaredMadeForKids: false
      }
    };

    // Start resumable upload session
    const uploadResponse = await fetch(
      "https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json; charset=UTF-8",
          "X-Upload-Content-Length": String(fileSize),
          "X-Upload-Content-Type": mimeType
        },
        body: JSON.stringify(metadata),
        cache: "no-store"
      }
    );

    if (!uploadResponse.ok) {
      const errorText = await uploadResponse.text();
      console.error("YouTube session error:", errorText);

      return responseError("YouTube upload session could not be created", 502);
    }

    const uploadUrl = uploadResponse.headers.get("location");

    if (!uploadUrl) {
      return responseError("YouTube did not return an upload session", 502);
    }

    return NextResponse.json(
      {
        success: true,
        message: "Upload session created",
        uploadUrl,
        fileSize
      },
      {
        headers: {
          "Cache-Control": "no-store"
        }
      }
    );

  } catch (error) {
    console.error("Upload session error:", error);

    return responseError("Internal upload error", 500);
  }
}
