import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MODEL = "gemini-3.8-flash";

export async function POST(request: NextRequest) {
  try {
    // 1. Environment variables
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

    // 2. Authentication
    const supabase = await createClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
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

    // 3. Request data
    const body = await request.json();

    const topic =
      typeof body.topic === "string"
        ? body.topic.trim()
        : "";

    const format =
      body.format === "short" ? "short" : "long";

    const language =
      typeof body.language === "string"
        ? body.language
        : "Hindi + Hinglish";

    if (!topic || topic.length > 300) {
      return NextResponse.json(
        {
          success: false,
          error: "Enter a valid topic (max 300 characters).",
        },
        { status: 400 }
      );
    }

    // 4. AI prompt
    const prompt = `
You are the professional AI scriptwriter of LIGHT X TECH.

Create an original and engaging YouTube video script.

VIDEO TOPIC: ${topic}

VIDEO FORMAT:
${
  format === "short"
    ? "YouTube Short, approximately 45-60 seconds."
    : "Long YouTube video, approximately 5-8 minutes."
}

LANGUAGE: ${language}

Channel subjects:
- Technology
- Artificial Intelligence
- Cybersecurity awareness
- Ethical hacking education
- Android tips
- Computer tutorials
- Digital safety

Rules:
1. Write original content.
2. Use simple Indian Hindi/Hinglish.
3. Start with an engaging and truthful hook.
4. Keep explanations beginner-friendly.
5. Never invent facts or statistics.
6. Cybersecurity topics must remain educational.
7. Include a natural call to action.
8. Make the script suitable for voice-over.

Return ONLY valid JSON:

{
  "title": "YouTube title",
  "description": "YouTube description",
  "tags": ["tag1", "tag2", "tag3"],
  "script": "Complete voice-over script",
  "hook": "Opening hook",
  "estimatedDuration": "Estimated duration"
}
`;

    // 5. Gemini API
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
              parts: [
                {
                  text: prompt,
                },
              ],
            },
          ],
          generationConfig: {
            responseMimeType: "application/json",
            temperature: 0.7,
            maxOutputTokens: 6000,
          },
        }),
        signal: AbortSignal.timeout(45000),
      }
    );

    const result = await response.json();

    if (!response.ok) {
      console.error("Gemini API error:", result);

      return NextResponse.json(
        {
          success: false,
          error:
            result?.error?.message ||
            "Gemini API request failed. Check model access or quota.",
        },
        { status: 502 }
      );
    }

    // 6. Extract AI response
    const generatedText =
      result?.candidates?.[0]?.content?.parts
        ?.map((part: { text?: string }) => part.text || "")
        .join("")
        .trim();

    if (!generatedText) {
      return NextResponse.json(
        {
          success: false,
          error: "AI returned an empty response.",
        },
        { status: 502 }
      );
    }

    // 7. Parse JSON
    let scriptData;

    try {
      scriptData = JSON.parse(generatedText);
    } catch (error) {
      console.error("JSON parsing error:", error);

      return NextResponse.json(
        {
          success: false,
          error: "AI returned invalid JSON. Please retry.",
        },
        { status: 502 }
      );
    }

    if (
      typeof scriptData.script !== "string" ||
      !scriptData.script.trim()
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "Generated script is missing.",
        },
        { status: 502 }
      );
    }

    // 8. SUCCESS RESPONSE
    // Both formats are returned for frontend compatibility.
    return NextResponse.json({
      success: true,
      model: MODEL,
      format,
      topic,

      script: scriptData,

      data: scriptData,
    });

  } catch (error) {
    console.error("Script generation error:", error);

    return NextResponse.json(
      {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Script generation failed.",
      },
      { status: 500 }
    );
  }
}
