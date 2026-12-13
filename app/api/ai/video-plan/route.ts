import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MODEL = "gemini-3.8-flash";

export async function POST(request: NextRequest) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    const ownerEmail = process.env.OWNER_EMAIL;

    if (!apiKey || !ownerEmail) {
      return NextResponse.json(
        { success: false, error: "AI configuration missing." },
        { status: 500 }
      );
    }

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json(
        { success: false, error: "Please login first." },
        { status: 401 }
      );
    }

    if (user.email?.toLowerCase() !== ownerEmail.toLowerCase()) {
      return NextResponse.json(
        { success: false, error: "Access denied." },
        { status: 403 }
      );
    }

    const body = await request.json();

    const script =
      typeof body.script === "string" ? body.script.trim() : "";

    const format = body.format === "short" ? "short" : "long";

    if (!script || script.length > 20000) {
      return NextResponse.json(
        { success: false, error: "Valid script required." },
        { status: 400 }
      );
    }

    const prompt = `
You are a professional cinematic video director for LIGHT X TECH.

Create a detailed scene-by-scene video plan from this script.

FORMAT: ${
      format === "short"
        ? "YouTube Shorts, vertical 9:16, approximately 50 seconds"
        : "YouTube Long Video, horizontal 16:9"
    }

SCRIPT:
${script}

RULES:
1. Create 6-10 scenes for a short video.
2. Create 10-20 scenes for a long video.
3. Keep every scene relevant to the narration.
4. Use cinematic, realistic technology visuals.
5. Include Hindi/Hinglish narration.
6. Add short readable subtitles.
7. Give detailed AI visual prompts.
8. Use safe educational technology imagery.
9. Keep scenes in logical order.
10. Return valid JSON only. No markdown.

JSON FORMAT:

{
  "videoTitle": "Video title",
  "format": "${format}",
  "aspectRatio": "${format === "short" ? "9:16" : "16:9"}",
  "scenes": [
    {
      "sceneNumber": 1,
      "durationSeconds": 5,
      "visualPrompt": "Detailed cinematic visual description",
      "narration": "Hindi Hinglish narration",
      "subtitle": "Short subtitle",
      "transition": "Fade"
    }
  ],
  "backgroundMusic": "Music mood",
  "editingStyle": "Editing style",
  "totalDurationSeconds": 50
}
`;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          contents: [
            {
              role: "user",
              parts: [{ text: prompt }],
            },
          ],
          generationConfig: {
            responseMimeType: "application/json",
            temperature: 0.6,
            maxOutputTokens: 6000,
          },
        }),
        signal: AbortSignal.timeout(45000),
      }
    );

    const result = await response.json();

    if (!response.ok) {
      const apiError =
        result?.error?.message || "Unknown Gemini API error.";

      console.error("Gemini Video Planner API Error:", {
        status: response.status,
        message: apiError,
      });

      return NextResponse.json(
        {
          success: false,
          error: `Gemini API Error (${response.status}): ${apiError}`,
        },
        { status: 502 }
      );
    }

    const generatedText =
      result?.candidates?.[0]?.content?.parts
        ?.map((part: { text?: string }) => part.text || "")
        .join("")
        .trim();

    if (!generatedText) {
      return NextResponse.json(
        {
          success: false,
          error: "Gemini returned an empty response. Please try again.",
        },
        { status: 502 }
      );
    }

    let plan;

    try {
      plan = JSON.parse(generatedText);
    } catch (error) {
      console.error("Video plan JSON parsing failed:", error);

      return NextResponse.json(
        {
          success: false,
          error: "AI returned invalid JSON. Please generate scenes again.",
        },
        { status: 502 }
      );
    }

    if (!Array.isArray(plan.scenes) || plan.scenes.length === 0) {
      return NextResponse.json(
        {
          success: false,
          error: "AI returned no video scenes.",
        },
        { status: 502 }
      );
    }

    return NextResponse.json({
      success: true,
      model: MODEL,
      plan,
    });

  } catch (error) {
    console.error("Video Planner Error:", error);

    const message =
      error instanceof Error ? error.message : "Unknown server error.";

    return NextResponse.json(
      {
        success: false,
        error: message.includes("abort")
          ? "Gemini request timed out. Please try again."
          : `Video planner error: ${message}`,
      },
      { status: 500 }
    );
  }
}
