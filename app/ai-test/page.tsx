"use client";

import { useState } from "react";

export default function AITestPage() {
  const [topic, setTopic] = useState("");
  const [format, setFormat] = useState("short");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState("");

  async function generateScript() {
    setLoading(true);
    setResult(null);
    setError("");

    try {
      const response = await fetch("/api/ai/script", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          topic,
          format,
          language: "Hinglish",
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Generation failed");
      }

      setResult(data.data);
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
          LIGHT X TECH AI
        </h1>

        <p className="text-gray-400 mt-2">
          Gemini Script Generator
        </p>

        <div className="mt-8 space-y-4">
          <input
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="Enter video topic..."
            maxLength={300}
            className="w-full p-4 rounded-xl bg-[#111827] border border-gray-700 outline-none"
          />

          <select
            value={format}
            onChange={(e) => setFormat(e.target.value)}
            className="w-full p-4 rounded-xl bg-[#111827] border border-gray-700"
          >
            <option value="short">YouTube Short</option>
            <option value="long">Long Video</option>
          </select>

          <button
            onClick={generateScript}
            disabled={loading || !topic.trim()}
            className="w-full p-4 rounded-xl bg-cyan-500 text-black font-bold disabled:opacity-50"
          >
            {loading ? "Generating..." : "GENERATE SCRIPT"}
          </button>
        </div>

        {error && (
          <div className="mt-6 p-4 rounded-xl bg-red-950 text-red-300">
            {error}
          </div>
        )}

        {result && (
          <div className="mt-8 p-5 rounded-xl bg-[#111827] border border-cyan-900 space-y-4">
            <h2 className="text-xl font-bold text-cyan-400">
              {result.title}
            </h2>

            <p className="text-gray-300 whitespace-pre-wrap">
              {result.script}
            </p>

            <h3 className="font-bold">Description</h3>
            <p className="text-gray-400">{result.description}</p>

            <h3 className="font-bold">Tags</h3>
            <p className="text-gray-400">
              {result.tags?.join(", ")}
            </p>

            <p className="text-sm text-gray-500">
              Duration: {result.estimatedDuration}
            </p>
          </div>
        )}
      </div>
    </main>
  );
}
