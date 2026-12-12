import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const tokenHash = request.nextUrl.searchParams.get("token_hash");

    if (!tokenHash) {
      return NextResponse.redirect(
        new URL("/login?error=missing_token", request.url)
      );
    }

    const supabase = await createClient();

    const { error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type: "recovery",
    });

    if (error) {
      console.error("Recovery verification failed:", error.message);

      return NextResponse.redirect(
        new URL("/login?error=invalid_or_expired_link", request.url)
      );
    }

    return NextResponse.redirect(
      new URL("/auth/reset-password?verified=1", request.url)
    );

  } catch (error) {
    console.error("Recovery callback error:", error);

    return NextResponse.redirect(
      new URL("/login?error=recovery_failed", request.url)
    );
  }
}
