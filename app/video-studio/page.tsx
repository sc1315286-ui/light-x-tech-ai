import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user || user.email !== process.env.OWNER_EMAIL) {
      return NextResponse.json(
        { error: "Owner access required." },
        { status: 403 }
      );
    }

    const body = await request.json();
    const prompt = String(body.prompt || "").trim();

    if (!prompt || prompt.length > 300) {
      return NextResponse.json(
        { error: "Prompt must be 1–300 characters." },
        { status: 400 }
      );
    }

    const params = new URLSearchParams({
      action: "query",
      format: "json",
      list: "search",
      srsearch: prompt,
      srnamespace: "6",
      srlimit: "30",
    });

    const searchResponse = await fetch(
      `https://commons.wikimedia.org/w/api.php?${params}`,
      {
        headers: {
          "User-Agent": "LIGHTXTECH-Autopilot/1.0"
        },
        cache: "no-store",
      }
    );

    const searchData = await searchResponse.json();

    if (!searchResponse.ok || searchData.error) {
      throw new Error(
        searchData.error?.info || "Wikimedia search failed."
      );
    }

    const results = searchData.query?.search || [];

    if (!results.length) {
      return NextResponse.json({
        success: true,
        count: 0,
        images: [],
      });
    }

    const infoParams = new URLSearchParams({
      action: "query",
      format: "json",
      prop: "imageinfo",
      titles: results.map((item: any) => item.title).join("|"),
      iiprop: "url|mime|extmetadata",
      iiurlwidth: "1200",
    });

    const infoResponse = await fetch(
      `https://commons.wikimedia.org/w/api.php?${infoParams}`,
      {
        headers: {
          "User-Agent": "LIGHTXTECH-Autopilot/1.0"
        },
        cache: "no-store",
      }
    );

    const infoData = await infoResponse.json();

    if (!infoResponse.ok || infoData.error) {
      throw new Error(
        infoData.error?.info || "Image details failed."
      );
    }

    const pages = Object.values(
      infoData.query?.pages || {}
    ) as any[];

    const images = pages
      .map((page: any) => {
        const info = page.imageinfo?.[0];

        if (!info) return null;

        const mime = info.mime || "";

        if (
          !["image/jpeg", "image/png", "image/webp"].includes(mime)
        ) {
          return null;
        }

        const meta = info.extmetadata || {};

        const license =
          meta.LicenseShortName?.value || "";

        if (!license) return null;

        return {
          title: page.title,
          imageUrl: info.thumburl || info.url,
          sourceUrl: info.descriptionurl,
          mimeType: mime,
          creator: meta.Artist?.value || "Unknown",
          license,
          licenseUrl: meta.LicenseUrl?.value || "",
        };
      })
      .filter(Boolean)
      .slice(0, 12);

    return NextResponse.json({
      success: true,
      count: images.length,
      images,
      source: "Wikimedia Commons",
    });

  } catch (error) {
    console.error("Scene search error:", error);

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Unable to search images.",
      },
      { status: 500 }
    );
  }
}
