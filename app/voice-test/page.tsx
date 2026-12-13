"use client";

import { useState } from "react";

export default function VoiceTest() {
  const [script, setScript] = useState("");
  const [voice, setVoice] = useState("Charon");
  const [loading, setLoading] = useState(false);
  const [audioUrl, setAudioUrl] = useState("");
  const [error, setError] = useState("");

  async function generateVoice() {
    setLoading(true);
    setError("");
    setAudioUrl("");

    try {
      const response = await fetch("/api/ai/voice", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ script, voice }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Voice generation failed");
      }

      const blob = await response.blob();

      if (!blob.type.startsWith("audio/")) {
        throw new Error("Invalid audio response");
      }

      setAudioUrl(URL.createObjectURL(blob));
    } catch (err: any) {
      setError(err.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#070b16] text-white p-5">
      <div className="max-w-2xl mx-auto pt-10">
        <h1 className="text-3xl font-bold text-cyan-400">
          LIGHT X TECH
        </h1>

        <p className="text-gray-400 mt-2">
          AI Voice Generator
        </p>

        <textarea
          value={script}
          onChange={(e) => setScript(e.target.value)}
          maxLength={4000}
          placeholder="Enter Hindi/Hinglish narration..."
          className="w-full h-52 mt-8 p-4 rounded-xl bg-[#111827] border border-gray-700 outline-none"
        />

        <select
          value={voice}
          onChange={(e) => setVoice(e.target.value)}
          className="w-full mt-4 p-4 rounded-xl bg-[#111827] border border-gray-700"
        >
          <option value="Charon">Charon</option>
          <option value="Kore">Kore</option>
          <option value="Fenrir">Fenrir</option>
          <option value="Puck">Puck</option>
          <option value="Aoede">Aoede</option>
        </select>

        <button
          onClick={generateVoice}
          disabled={loading || !script.trim()}
          className="w-full mt-4 p-4 rounded-xl bg-cyan-500 text-black font-bold disabled:opacity-50"
        >
          {loading ? "GENERATING VOICE..." : "GENERATE VOICE"}
        </button>

        {error && (
          <div className="mt-6 p-4 rounded-xl bg-red-950 text-red-300">
            {error}
          </div>
        )}

        {audioUrl && (
          <div className="mt-8 p-5 rounded-xl bg-[#111827] border border-cyan-900">
            <h2 className="text-xl font-bold text-cyan-400">
              Voice Generated Successfully
            </h2>

            <audio
              controls
              src={audioUrl}
              className="w-full mt-5"
            />

            <a
              href={audioUrl}
              download="light-x-tech-voice.wav"
              className="block text-center mt-5 p-3 rounded-xl bg-cyan-500 text-black font-bold"
            >
              DOWNLOAD AUDIO
            </a>
          </div>
        )}
      </div>
    </main>
  );
}
