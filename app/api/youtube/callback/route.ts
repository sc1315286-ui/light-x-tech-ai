import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  return NextResponse.json(
    {
      success: false,
      message: "YouTube OAuth callback is not configured yet."
    },
    { status: 501 }
  );
}
