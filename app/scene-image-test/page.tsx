"use client";

import { useState } from "react";

export default function SceneImageTest() {
  const [prompt, setPrompt] = useState(
    "A futuristic computer workstation in a dark cyber technology room, cinematic blue and purple neon lighting"
  );

  const [format, setFormat] = useState("short");
  const [image, setImage] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function generateImage() {
    setLoading(true);
    setError("");
    setImage("");

    try {
      const response = await fetch("/api/ai/scene-image", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ prompt, format }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Image generation failed.");
      }

      setImage(data.imageDataUrl);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#070914] text-white p-5">
      <div className="max-w-2xl mx-auto py-10">
        <h1 className="text-3xl font-bold">
          LIGHT X TECH
        </h1>

        <p className="text-cyan-400 mt-2">
          AI Scene Image Generator
        </p>

        <div className="mt-8 space-y-5">
          <div>
            <label className="block mb-2 text-sm">
              Scene Prompt
            </label>

            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              className="w-full h-32 rounded-xl bg-[#12182b] border border-gray-700 p-4 outline-none"
            />
          </div>

          <div>
            <label className="block mb-2 text-sm">
              Video Format
            </label>

            <select
              value={format}
              onChange={(e) => setFormat(e.target.value)}
              className="w-full rounded-xl bg-[#12182b] border border-gray-700 p-3"
            >
              <option value="short">Shorts (9:16)</option>
              <option value="long">Long Video (16:9)</option>
            </select>
          </div>

          <button
            onClick={generateImage}
            disabled={loading || !prompt.trim()}
            className="w-full rounded-xl bg-cyan-500 text-black font-bold p-4 disabled:opacity-50"
          >
            {loading ? "Generating Image..." : "Generate AI Image"}
          </button>

          {error && (
            <div className="rounded-xl bg-red-950 border border-red-500 p-4 text-red-300">
              {error}
            </div>
          )}

          {image && (
            <div className="space-y-3">
              <h2 className="font-bold text-lg">
                Generated Scene
              </h2>

              <img
                src={image}
                alt="AI generated scene"
                className="w-full rounded-xl border border-cyan-500"
              />
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
