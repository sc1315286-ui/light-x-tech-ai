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
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const body = await request.json();
    const prompt = String(body.prompt || "").trim();

    if (!prompt || prompt.length > 300) {
      return NextResponse.json(
        { error: "Invalid search prompt" },
        { status: 400 }
      );
    }

    const searchParams = new URLSearchParams({
      action: "query",
      format: "json",
      list: "search",
      srsearch: prompt,
      srnamespace: "6",
      srlimit: "15",
    });

    const searchResponse = await fetch(
      `https://commons.wikimedia.org/w/api.php?${searchParams}`,
      {
        headers: {
          "User-Agent": "LIGHTXTECH-Autopilot/1.0 (contact: owner)",
        },
        cache: "no-store",
      }
    );

    const searchData = await searchResponse.json();

    if (!searchResponse.ok || searchData.error) {
      return NextResponse.json({
        success: false,
        stage: "search",
        error: searchData.error?.info || "Wikimedia search failed",
        status: searchResponse.status,
      });
    }

    const results = searchData.query?.search || [];

    if (!results.length) {
      return NextResponse.json({
        success: true,
        count: 0,
        stage: "search",
        message: "Wikimedia returned no matching file pages.",
        debug: {
          searchTerm: prompt,
          totalHits: searchData.query?.searchinfo?.totalhits ?? 0,
        },
        images: [],
      });
    }

    const titles = results.map((item: any) => item.title);

    const infoParams = new URLSearchParams({
      action: "query",
      format: "json",
      prop: "imageinfo",
      titles: titles.join("|"),
      iiprop: "url|extmetadata",
      iiurlwidth: "1200",
    });

    const infoResponse = await fetch(
      `https://commons.wikimedia.org/w/api.php?${infoParams}`,
      {
        headers: {
          "User-Agent": "LIGHTXTECH-Autopilot/1.0 (contact: owner)",
        },
        cache: "no-store",
      }
    );

    const infoData = await infoResponse.json();

    if (!infoResponse.ok || infoData.error) {
      return NextResponse.json({
        success: false,
        stage: "imageinfo",
        error: infoData.error?.info || "Image details failed",
      });
    }

    const pages = Object.values(
      infoData.query?.pages || {}
    ) as any[];

    const images = pages
      .map((page: any) => {
        const info = page.imageinfo?.[0];

        if (!info) return null;

        const meta = info.extmetadata || {};

        return {
          title: page.title,
          imageUrl: info.thumburl || info.url,
          sourceUrl: info.descriptionurl,
          creator: meta.Artist?.value || "Unknown",
          license: meta.LicenseShortName?.value || "Unknown",
          licenseUrl: meta.LicenseUrl?.value || "",
        };
      })
      .filter(Boolean);

    return NextResponse.json({
      success: true,
      count: images.length,
      searchedResults: results.length,
      images,
    });
  } catch (error) {
    console.error("Scene search diagnostic:", error);

    return NextResponse.json(
      {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Unexpected server error",
      },
      { status: 500 }
    );
  }
}
