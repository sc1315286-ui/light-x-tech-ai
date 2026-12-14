import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MODEL = "gemini-3.8-flash";

function cleanJSON(text: string) {
  return text
    .replace(/```json/gi, "")
    .replace(/```/g, "")
    .trim();
}

function normalizePlan(raw: any, format: string) {
  if (!raw || typeof raw !== "object") {
    throw new Error("Invalid AI plan.");
  }

  if (!Array.isArray(raw.scenes) || raw.scenes.length === 0) {
    throw new Error("AI returned no scenes.");
  }

  const scenes = raw.scenes.map((scene: any, index: number) => {
    const duration = Number(scene.durationSeconds);

    return {
      sceneNumber: index + 1,
      durationSeconds:
        Number.isFinite(duration) && duration > 0
          ? Math.min(duration, 60)
          : 5,
      visualPrompt:
        typeof scene.visualPrompt === "string"
          ? scene.visualPrompt
          : "Cinematic technology background, dark cyber environment.",
      narration:
        typeof scene.narration === "string"
          ? scene.narration
          : "",
      subtitle:
        typeof scene.subtitle === "string"
          ? scene.subtitle
          : "",
      transition:
        typeof scene.transition === "string"
          ? scene.transition
          : "Fade",
    };
  });

  const totalDurationSeconds = scenes.reduce(
    (total: number, scene: any) =>
      total + scene.durationSeconds,
    0
  );

  return {
    videoTitle:
      typeof raw.videoTitle === "string"
        ? raw.videoTitle
        : "LIGHT X TECH Video",
    format,
    aspectRatio: format === "short" ? "9:16" : "16:9",
    scenes,
    backgroundMusic:
      typeof raw.backgroundMusic === "string"
        ? raw.backgroundMusic
        : "Cinematic technology background music",
    editingStyle:
      typeof raw.editingStyle === "string"
        ? raw.editingStyle
        : "Modern cinematic editing",
    totalDurationSeconds,
  };
}

export async function POST(request: NextRequest) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    const ownerEmail = process.env.OWNER_EMAIL;

    if (!apiKey || !ownerEmail) {
      return NextResponse.json(
        {
          success: false,
          error: "AI configuration missing.",
        },
        { status: 500 }
      );
    }

    const supabase = await createClient();

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json(
        {
          success: false,
          error: "Please login first.",
        },
        { status: 401 }
      );
    }

    if (
      user.email?.toLowerCase() !==
      ownerEmail.toLowerCase()
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "Access denied.",
        },
        { status: 403 }
      );
    }

    const body = await request.json();

    const script =
      typeof body.script === "string"
        ? body.script.trim()
        : "";

    const rawFormat = String(body.format || "").toLowerCase();

    const format =
      rawFormat.includes("short") ||
      rawFormat.includes("9:16")
        ? "short"
        : "long";

    const language =
      typeof body.language === "string"
        ? body.language
        : "Hindi";

    if (!script || script.length > 20000) {
      return NextResponse.json(
        {
          success: false,
          error: "Valid script required.",
        },
        { status: 400 }
      );
    }

    const prompt = `
You are a professional cinematic video director for LIGHT X TECH.

Create a complete scene-by-scene video plan.

VIDEO FORMAT:
${format === "short" ? "YouTube Shorts, vertical 9:16, approximately 50-60 seconds." : "YouTube Long Video, horizontal 16:9."}

LANGUAGE: ${language}

SCRIPT:
${script}

RULES:
1. Create 6-10 scenes for Shorts.
2. Create 10-20 scenes for long videos.
3. Every scene must have meaningful narration.
4. Keep narration relevant to the original script.
5. Use cinematic and realistic technology visuals.
6. Write short readable subtitles.
7. Include detailed visualPrompt.
8. Use safe educational technology imagery.
9. Keep scenes in logical order.
10. Return valid JSON only.
11. Do not use Markdown.
12. Do not add text outside JSON.

OUTPUT FORMAT:

{
  "videoTitle": "Video title",
  "scenes": [
    {
      "durationSeconds": 5,
      "visualPrompt": "Detailed cinematic visual description",
      "narration": "Hindi narration",
      "subtitle": "Short subtitle",
      "transition": "Fade"
    }
  ],
  "backgroundMusic": "Cinematic technology music",
  "editingStyle": "Modern cinematic editing"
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
            temperature: 0.4,
            maxOutputTokens: 6000,
          },
        }),
        signal: AbortSignal.timeout(90000),
      }
    );

    const result = await response.json();

    if (!response.ok) {
      console.error("Gemini API Error:", result);

      return NextResponse.json(
        {
          success: false,
          error:
            result?.error?.message ||
            "Gemini API request failed.",
        },
        { status: 502 }
      );
    }

    const generatedText =
      result?.candidates?.[0]?.content?.parts
        ?.map((part: any) => part.text || "")
        .join("")
        .trim();

    if (!generatedText) {
      return NextResponse.json(
        {
          success: false,
          error: "Gemini returned an empty response.",
        },
        { status: 502 }
      );
    }

    let rawPlan;

    try {
      rawPlan = JSON.parse(cleanJSON(generatedText));
    } catch {
      console.error(
        "Invalid Gemini JSON:",
        generatedText
      );

      return NextResponse.json(
        {
          success: false,
          error: "AI returned invalid JSON. Please retry.",
        },
        { status: 502 }
      );
    }

    const plan = normalizePlan(rawPlan, format);

    return NextResponse.json({
      success: true,
      model: MODEL,
      plan,
      data: plan,
    });

  } catch (error) {
    console.error("Video Planner Error:", error);

    const message =
      error instanceof Error
        ? error.message
        : "Unknown server error.";

    return NextResponse.json(
      {
        success: false,
        error: message.includes("abort")
          ? "Gemini request timed out. Please try again."
          : message,
      },
      { status: 500 }
    );
  }
}
