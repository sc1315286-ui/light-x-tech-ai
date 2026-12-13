import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function isAllowedLicense(license: string) {
  const value = license.toLowerCase();

  return (
    value.includes("cc0") ||
    value.includes("cc by") ||
    value.includes("cc-by") ||
    value.includes("creative commons attribution") ||
    value.includes("public domain")
  );
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json(
        { error: "Please login first." },
        { status: 401 }
      );
    }

    if (user.email !== process.env.OWNER_EMAIL) {
      return NextResponse.json(
        { error: "Owner access required." },
        { status: 403 }
      );
    }

    const body = await request.json();

    const prompt =
      typeof body.prompt === "string"
        ? body.prompt.trim()
        : "";

    if (!prompt || prompt.length > 300) {
      return NextResponse.json(
        { error: "Prompt must be 1–300 characters." },
        { status: 400 }
      );
    }

    const params = new URLSearchParams({
      action: "query",
      format: "json",
      generator: "search",
      gsrsearch: prompt,
      gsrnamespace: "6",
      gsrlimit: "30",
      prop: "imageinfo",
      iiprop: "url|extmetadata",
      iiurlwidth: "1200",
    });

    const response = await fetch(
      `https://commons.wikimedia.org/w/api.php?${params}`,
      {
        headers: {
          "User-Agent": "LightXTechAutopilot/1.0 (educational project)",
        },
        cache: "no-store",
      }
    );

    if (!response.ok) {
      throw new Error(`Wikimedia API error: ${response.status}`);
    }

    const data = await response.json();

    if (data.error) {
      throw new Error(data.error.info || "Wikimedia API error");
    }

    const pages = Object.values(
      data?.query?.pages || {}
    ) as any[];

    const images = pages
      .map((page: any) => {
        const info = page.imageinfo?.[0];

        if (!info) return null;

        const meta = info.extmetadata || {};

        const license =
          meta.LicenseShortName?.value || "";

        if (!isAllowedLicense(license)) {
          return null;
        }

        const mime = info.mime || "";

        if (
          !["image/jpeg", "image/png", "image/webp"].includes(mime)
        ) {
          return null;
        }

        return {
          title: page.title,
          imageUrl: info.thumburl || info.url,
          sourceUrl: info.descriptionurl,
          creator: meta.Artist?.value || "Unknown",
          credit: meta.Credit?.value || "",
          license,
          licenseUrl: meta.LicenseUrl?.value || "",
        };
      })
      .filter(Boolean)
      .slice(0, 12);

    return NextResponse.json({
      success: true,
      count: images.length,
      searchedResults: pages.length,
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
            : "Unable to search scene images.",
      },
      { status: 500 }
    );
  }
}
