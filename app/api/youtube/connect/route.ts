import { NextRequest, NextResponse } from "next/server";
import { randomBytes, createHash } from "crypto";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    // 1. Check required configuration
    const clientId = process.env.GOOGLE_CLIENT_ID;
    const ownerEmail = process.env.OWNER_EMAIL?.trim().toLowerCase();

    if (!clientId || !ownerEmail) {
      return NextResponse.json(
        { error: "Server configuration is incomplete" },
        { status: 500 }
      );
    }

    // 2. Verify Supabase authenticated user
    const supabase = await createClient();

    const {
      data: { user },
      error
    } = await supabase.auth.getUser();

    if (error || !user?.email) {
      return NextResponse.redirect(
        new URL("/login", request.url)
      );
    }

    // 3. Only allow verified owner
    if (user.email.trim().toLowerCase() !== ownerEmail) {
      return NextResponse.json(
        { error: "Access denied" },
        { status: 403 }
      );
    }

    // 4. Generate secure OAuth state and PKCE
    const state = randomBytes(32).toString("hex");

    const codeVerifier = randomBytes(32).toString("base64url");

    const codeChallenge = createHash("sha256")
      .update(codeVerifier)
      .digest("base64url");

    const redirectUri =
      `${request.nextUrl.origin}/api/youtube/callback`;

    // 5. Google OAuth configuration
    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: "code",

      scope: [
        "openid",
        "email",
        "profile",

        // Read channel information
        "https://www.googleapis.com/auth/youtube.readonly",

        // Upload videos to YouTube
        "https://www.googleapis.com/auth/youtube.upload"
      ].join(" "),

      access_type: "offline",
      prompt: "consent",
      state,

      code_challenge: codeChallenge,
      code_challenge_method: "S256"
    });

    const googleUrl =
      `https://accounts.google.com/o/oauth2/v2/auth?${params}`;

    const response = NextResponse.redirect(googleUrl);

    // 6. Secure temporary cookies
    response.cookies.set("youtube_oauth_state", state, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/api/youtube",
      maxAge: 600
    });

    response.cookies.set("youtube_code_verifier", codeVerifier, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/api/youtube",
      maxAge: 600
    });

    return response;

  } catch (error) {
    console.error("YouTube OAuth Error:", error);

    return NextResponse.json(
      { error: "Unable to start YouTube connection" },
      { status: 500 }
    );
  }
}
