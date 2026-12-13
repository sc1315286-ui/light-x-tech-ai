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
    const { data: { user } } = await supabase.auth.getUser();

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
        { success: false, error: "Valid script required (max 20,000 characters)." },
        { status: 400 }
      );
    }

    const prompt = `
You are a professional video director for LIGHT X TECH,
an Indian technology education YouTube channel.

Convert the following script into a detailed scene-by-scene video plan.

FORMAT: ${format === "short" ? "YouTube Short, vertical 9:16" : "Long YouTube video, horizontal 16:9"}

SCRIPT:
${script}

Rules:
1. Keep every scene relevant to the script.
2. Use realistic technology visuals and cinematic editing.
3. Include Hindi/Hinglish narration for every scene.
4. Add readable Hindi/Hinglish subtitle text.
5. Include visual descriptions suitable for AI video generation.
6. Avoid fake facts and misleading visuals.
7. Use safe, educational cybersecurity imagery.
8. Keep scenes in logical order.

Return ONLY valid JSON in this format:

{
  "videoTitle": "Video title",
  "format": "${format}",
  "aspectRatio": "${format === "short" ? "9:16" : "16:9"}",
  "scenes": [
    {
      "sceneNumber": 1,
      "durationSeconds": 5,
      "visualPrompt": "Detailed visual description",
      "narration": "Hindi or Hinglish voice-over",
      "subtitle": "Short subtitle",
      "transition": "Fade"
    }
  ],
  "backgroundMusic": "Suggested music mood",
  "editingStyle": "Editing style",
  "totalDurationSeconds": 60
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
      console.error("Gemini error:", result);

      return NextResponse.json(
        { success: false, error: "Video planning failed. Check Gemini quota or API configuration." },
        { status: 502 }
      );
    }

    const text =
      result?.candidates?.[0]?.content?.parts
        ?.map((part: { text?: string }) => part.text || "")
        .join("")
        .trim();

    if (!text) {
      return NextResponse.json(
        { success: false, error: "Empty AI response." },
        { status: 502 }
      );
    }

    let plan;

    try {
      plan = JSON.parse(text);
    } catch {
      return NextResponse.json(
        { success: false, error: "Invalid video plan returned by AI." },
        { status: 502 }
      );
    }

    if (!Array.isArray(plan.scenes) || plan.scenes.length === 0) {
      return NextResponse.json(
        { success: false, error: "AI returned no scenes." },
        { status: 502 }
      );
    }

    return NextResponse.json({
      success: true,
      model: MODEL,
      plan,
    });

  } catch (error) {
    console.error("Video planning error:", error);

    return NextResponse.json(
      { success: false, error: "Video planner encountered an error." },
      { status: 500 }
    );
  }
}
