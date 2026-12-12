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

function jsonError(message: string, status: number) {
  return NextResponse.json(
    {
      success: false,
      error: message
    },
    { status }
  );
}

// DECRYPT AES-256-GCM TOKEN

function decryptToken(encryptedToken: string, key: Buffer) {
  const parts = encryptedToken.split(":");

  if (parts.length !== 3) {
    throw new Error("Invalid encrypted token format");
  }

  const iv = Buffer.from(parts[0], "hex");
  const tag = Buffer.from(parts[1], "hex");
  const encrypted = Buffer.from(parts[2], "hex");

  if (iv.length !== 12 || tag.length !== 16) {
    throw new Error("Invalid token encryption data");
  }

  const decipher = createDecipheriv(
    "aes-256-gcm",
    key,
    iv
  );

  decipher.setAuthTag(tag);

  const decrypted = Buffer.concat([
    decipher.update(encrypted),
    decipher.final()
  ]);

  return decrypted.toString("utf8");
}

// ENCRYPT REFRESHED ACCESS TOKEN

function encryptToken(token: string, key: Buffer) {
  const iv = randomBytes(12);

  const cipher = createCipheriv(
    "aes-256-gcm",
    key,
    iv
  );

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

export async function GET(request: NextRequest) {
  try {

    // 1. ENVIRONMENT VARIABLES

    const clientId = process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;

    const ownerEmail =
      process.env.OWNER_EMAIL?.trim().toLowerCase();

    const supabaseUrl = process.env.SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    const encryptionKeyHex =
      process.env.TOKEN_ENCRYPTION_KEY;

    if (
      !clientId ||
      !clientSecret ||
      !ownerEmail ||
      !supabaseUrl ||
      !serviceKey ||
      !encryptionKeyHex
    ) {
      return jsonError(
        "Server configuration incomplete",
        500
      );
    }

    if (!/^[a-fA-F0-9]{64}$/.test(encryptionKeyHex)) {
      return jsonError(
        "Invalid encryption key configuration",
        500
      );
    }

    const encryptionKey = Buffer.from(
      encryptionKeyHex,
      "hex"
    );

    if (encryptionKey.length !== 32) {
      return jsonError(
        "Invalid encryption key",
        500
      );
    }

    // 2. AUTHENTICATE OWNER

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
      return jsonError(
        "Unauthorized access",
        401
      );
    }

    // 3. ADMIN DATABASE CLIENT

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

    // 4. GET LATEST YOUTUBE CONNECTION

    const {
      data: connection,
      error: databaseError
    } = await admin
      .from("youtube_connections")
      .select(`
        id,
        channel_id,
        channel_title,
        access_token_encrypted,
        refresh_token_encrypted,
        token_expires_at
      `)
      .order("created_at", {
        ascending: false
      })
      .limit(1)
      .maybeSingle();

    if (databaseError) {
      console.error(
        "YouTube database error:",
        databaseError.message
      );

      return jsonError(
        "Unable to read YouTube connection",
        500
      );
    }

    if (!connection) {
      return jsonError(
        "YouTube channel is not connected",
        404
      );
    }

    if (!connection.access_token_encrypted) {
      return jsonError(
        "Access token not found. Reconnect YouTube.",
        401
      );
    }

    // 5. DECRYPT ACCESS TOKEN

    let accessToken = decryptToken(
      connection.access_token_encrypted,
      encryptionKey
    );

    const expiresAt = connection.token_expires_at
      ? new Date(connection.token_expires_at).getTime()
      : 0;

    // 6. REFRESH TOKEN IF EXPIRING SOON

    if (expiresAt <= Date.now() + 60000) {

      if (!connection.refresh_token_encrypted) {
        return jsonError(
          "Refresh token missing. Reconnect YouTube.",
          401
        );
      }

      const refreshToken = decryptToken(
        connection.refresh_token_encrypted,
        encryptionKey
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

      if (!refreshResponse.ok) {
        console.error(
          "Google token refresh failed:",
          refreshResponse.status
        );

        return jsonError(
          "YouTube session expired. Reconnect YouTube.",
          401
        );
      }

      const refreshed = await refreshResponse.json();

      if (!refreshed.access_token) {
        return jsonError(
          "Unable to refresh YouTube access token",
          401
        );
      }

      accessToken = refreshed.access_token;

      const updateData: Record<string, unknown> = {
        access_token_encrypted: encryptToken(
          accessToken,
          encryptionKey
        ),

        token_expires_at: new Date(
          Date.now() + (refreshed.expires_in ?? 3600) * 1000
        ).toISOString()
      };

      if (refreshed.refresh_token) {
        updateData.refresh_token_encrypted = encryptToken(
          refreshed.refresh_token,
          encryptionKey
        );
      }

      const { error: updateError } = await admin
        .from("youtube_connections")
        .update(updateData)
        .eq("id", connection.id);

      if (updateError) {
        console.error(
          "Token update failed:",
          updateError.message
        );

        return jsonError(
          "Unable to update YouTube session",
          500
        );
      }
    }

    // 7. FETCH YOUTUBE CHANNEL DETAILS

    const channelResponse = await fetch(
      "https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics,contentDetails&id=" +
        encodeURIComponent(connection.channel_id),
      {
        headers: {
          Authorization: `Bearer ${accessToken}`
        },

        cache: "no-store"
      }
    );

    if (!channelResponse.ok) {
      console.error(
        "YouTube API error:",
        channelResponse.status
      );

      return jsonError(
        "Unable to fetch YouTube channel information",
        channelResponse.status === 401 ? 401 : 502
      );
    }

    const channelData = await channelResponse.json();

    const channel = channelData.items?.[0];

    if (!channel) {
      return jsonError(
        "YouTube channel not found",
        404
      );
    }

    // 8. RETURN SAFE CHANNEL INFORMATION

    return NextResponse.json(
      {
        success: true,

        channel: {
          id: channel.id,

          title: channel.snippet?.title ?? "",

          description:
            channel.snippet?.description ?? "",

          customUrl:
            channel.snippet?.customUrl ?? "",

          thumbnail:
            channel.snippet?.thumbnails?.high?.url ??
            channel.snippet?.thumbnails?.default?.url ??
            "",

          country:
            channel.snippet?.country ?? "",

          publishedAt:
            channel.snippet?.publishedAt ?? "",

          statistics: {
            subscribers:
              channel.statistics?.subscriberCount ?? "0",

            hiddenSubscribers:
              channel.statistics?.hiddenSubscriberCount ?? false,

            totalViews:
              channel.statistics?.viewCount ?? "0",

            totalVideos:
              channel.statistics?.videoCount ?? "0"
          },

          uploadsPlaylistId:
            channel.contentDetails?.relatedPlaylists?.uploads ?? ""
        }
      },

      {
        headers: {
          "Cache-Control": "no-store"
        }
      }
    );

  } catch (error) {

    console.error(
      "YouTube channel API error:",
      error
    );

    return jsonError(
      "Internal server error while loading YouTube channel",
      500
    );
  }
}
