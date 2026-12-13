import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MODEL = "gemini-3.8-flash";

export async function POST(request: NextRequest) {
  try {
    // 1. Check environment variables
    const apiKey = process.env.GEMINI_API_KEY;
    const ownerEmail = process.env.OWNER_EMAIL;

    if (!apiKey || !ownerEmail) {
      return NextResponse.json(
        { success: false, error: "AI configuration missing." },
        { status: 500 }
      );
    }

    // 2. Verify logged-in user
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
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

    // 3. Read request
    const body = await request.json();

    const topic =
      typeof body.topic === "string" ? body.topic.trim() : "";

    const format =
      body.format === "short" ? "short" : "long";

    const language =
      body.language === "Hindi" ? "Hindi" : "Hinglish";

    if (!topic || topic.length > 300) {
      return NextResponse.json(
        { success: false, error: "Enter a valid topic (max 300 characters)." },
        { status: 400 }
      );
    }

    // 4. Create AI instructions
    const prompt = `
You are the professional AI scriptwriter of LIGHT X TECH,
an Indian technology and educational YouTube channel.

Create an original, accurate and engaging YouTube video script.

VIDEO TOPIC: ${topic}
VIDEO FORMAT: ${format === "short" ? "YouTube Short (45-60 seconds)" : "Long YouTube Video (5-8 minutes)"}
LANGUAGE: ${language}

Channel subjects:
- Technology
- AI tools and news
- Cybersecurity awareness
- Ethical hacking education
- Android tips and tricks
- Computer tutorials
- Digital safety

Rules:
1. Write original content. Never copy another creator.
2. Use simple Indian Hindi/Hinglish.
3. Start with a strong but truthful hook.
4. Keep explanations beginner-friendly.
5. Do not invent facts, statistics or news.
6. For cybersecurity topics, focus on education and protection.
7. Include a natural call to action.
8. Make the script suitable for voice-over.

Return ONLY valid JSON in this format:

{
  "title": "YouTube title",
  "description": "YouTube description",
  "tags": ["tag1", "tag2", "tag3"],
  "script": "Complete voice-over script",
  "hook": "Opening hook",
  "estimatedDuration": "Estimated duration"
}
`;

    // 5. Call Gemini API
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
          error: "Gemini could not generate the script. Check API configuration or quota.",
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
        { success: false, error: "AI returned an empty response." },
        { status: 502 }
      );
    }

    let scriptData;

    try {
      scriptData = JSON.parse(generatedText);
    } catch {
      return NextResponse.json(
        { success: false, error: "AI returned invalid JSON. Please retry." },
        { status: 502 }
      );
    }

    // 6. Return generated script
    return NextResponse.json({
      success: true,
      model: MODEL,
      format,
      topic,
      data: scriptData,
    });
  } catch (error) {
    console.error("Script generation error:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Something went wrong while generating the script.",
      },
      { status: 500 }
    );
  }
}
