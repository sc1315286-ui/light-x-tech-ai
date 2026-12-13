import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    // Owner authentication
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Unauthorized. Please login." },
        { status: 401 }
      );
    }

    const ownerEmail = process.env.OWNER_EMAIL;

    if (!ownerEmail || user.email !== ownerEmail) {
      return NextResponse.json(
        { error: "Owner access required." },
        { status: 403 }
      );
    }

    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        { error: "GEMINI_API_KEY is missing." },
        { status: 500 }
      );
    }

    const body = await request.json();

    const prompt =
      typeof body.prompt === "string" ? body.prompt.trim() : "";

    const format = body.format === "long" ? "long" : "short";

    if (!prompt || prompt.length > 3000) {
      return NextResponse.json(
        { error: "A prompt of 1–3000 characters is required." },
        { status: 400 }
      );
    }

    const aspectRatio = format === "short" ? "9:16" : "16:9";

    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image:generateContent",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text:
                    "Generate one cinematic, high-quality image for a technology YouTube video. " +
                    "Use realistic lighting, detailed composition and professional visual storytelling. " +
                    "Do not add captions, logos, watermarks or random text. Scene description: " +
                    prompt,
                },
              ],
            },
          ],
          generationConfig: {
            responseModalities: ["TEXT", "IMAGE"],
            imageConfig: {
              aspectRatio,
            },
          },
        }),
        cache: "no-store",
      }
    );

    const result = await response.json();

    if (!response.ok) {
      const message =
        result?.error?.message || "Gemini image generation failed.";

      return NextResponse.json(
        { error: message },
        { status: response.status }
      );
    }

    const parts = result?.candidates?.[0]?.content?.parts || [];

    const imagePart = parts.find(
      (part: any) => part.inlineData?.data
    );

    if (!imagePart) {
      return NextResponse.json(
        {
          error:
            result?.candidates?.[0]?.finishReason ||
            "Gemini did not return an image.",
        },
        { status: 502 }
      );
    }

    const mimeType = imagePart.inlineData.mimeType || "image/png";

    if (!["image/png", "image/jpeg", "image/webp"].includes(mimeType)) {
      return NextResponse.json(
        { error: "Unsupported image format returned by Gemini." },
        { status: 502 }
      );
    }

    return NextResponse.json({
      success: true,
      mimeType,
      imageDataUrl: `data:${mimeType};base64,${imagePart.inlineData.data}`,
    });
  } catch (error) {
    console.error("Scene image generation error:", error);

    return NextResponse.json(
      { error: "Internal server error while generating scene image." },
      { status: 500 }
    );
  }
}
