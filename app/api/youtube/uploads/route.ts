import { NextResponse } from "next/server";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const ownerEmail = process.env.OWNER_EMAIL?.trim().toLowerCase();
    const supabaseUrl = process.env.SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!ownerEmail || !supabaseUrl || !serviceKey) {
      return NextResponse.json(
        { success: false, error: "Server configuration incomplete" },
        { status: 500 }
      );
    }

    // Authenticate owner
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
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    // Admin database connection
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

    // Fetch latest 50 uploads
    const { data, error } = await admin
      .from("youtube_uploads")
      .select(`
        id,
        youtube_video_id,
        channel_id,
        title,
        description,
        privacy_status,
        upload_status,
        video_url,
        uploaded_at,
        created_at
      `)
      .order("created_at", { ascending: false })
      .limit(50);

    if (error) {
      console.error("Upload history error:", error);

      return NextResponse.json(
        { success: false, error: "Could not load upload history" },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        total: data?.length ?? 0,
        uploads: data ?? []
      },
      {
        headers: {
          "Cache-Control": "no-store"
        }
      }
    );

  } catch (error) {
    console.error("Uploads API error:", error);

    return NextResponse.json(
      { success: false, error: "Server error" },
      { status: 500 }
    );
  }
}
