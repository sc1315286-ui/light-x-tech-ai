import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MODEL = "gemini-3.8-flash-tts";

const ALLOWED_VOICES = [
  "Charon",
  "Kore",
  "Fenrir",
  "Puck",
  "Aoede",
];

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

    // Authentication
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

    // Request data
    const body = await request.json();

    const script =
      typeof body.script === "string"
        ? body.script.trim()
        : "";

    const voice =
      typeof body.voice === "string" &&
      ALLOWED_VOICES.includes(body.voice)
        ? body.voice
        : "Charon";

    if (!script || script.length > 4000) {
      return NextResponse.json(
        {
          success: false,
          error: "Script must contain 1-4000 characters.",
        },
        { status: 400 }
      );
    }

    // Gemini TTS request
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
              parts: [
                {
                  text:
                    "Speak naturally in clear Indian Hindi and Hinglish. " +
                    "Use an energetic, professional technology-documentary " +
                    "narration style. Read the following script exactly:\n\n" +
                    script,
                },
              ],
            },
          ],
          generationConfig: {
            responseModalities: ["AUDIO"],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: {
                  voiceName: voice,
                },
              },
            },
          },
        }),
        signal: AbortSignal.timeout(60000),
      }
    );

    const result = await response.json();

    if (!response.ok) {
      console.error("Gemini TTS error:", result);

      return NextResponse.json(
        {
          success: false,
          error: "Voice generation failed. Check API access or quota.",
        },
        { status: 502 }
      );
    }

    const audioPart = result?.candidates?.[0]?.content?.parts?.find(
      (part: any) => part.inlineData?.data
    );

    if (!audioPart) {
      return NextResponse.json(
        {
          success: false,
          error: "Gemini returned no audio.",
        },
        { status: 502 }
      );
    }

    const audioBytes = Buffer.from(
      audioPart.inlineData.data,
      "base64"
    );

    const mimeType = audioPart.inlineData.mimeType || "audio/wav";

    if (!mimeType.startsWith("audio/")) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid audio format returned.",
        },
        { status: 502 }
      );
    }

    // Return actual audio file
    return new NextResponse(new Uint8Array(audioBytes), {
      status: 200,
      headers: {
        "Content-Type": mimeType,
        "Content-Disposition": 'attachment; filename="light-x-tech-voice.wav"',
        "Content-Length": String(audioBytes.length),
        "Cache-Control": "no-store",
        "X-AI-Model": MODEL,
      },
    });

  } catch (error) {
    console.error("Voice generation error:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Voice generation encountered an error.",
      },
      { status: 500 }
    );
  }
}
