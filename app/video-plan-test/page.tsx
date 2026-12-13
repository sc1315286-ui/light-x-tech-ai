"use client";

import { useState } from "react";

export default function VideoPlanTest() {
  const [script, setScript] = useState("");
  const [format, setFormat] = useState("short");
  const [loading, setLoading] = useState(false);
  const [plan, setPlan] = useState<any>(null);
  const [error, setError] = useState("");

  async function generatePlan() {
    setLoading(true);
    setPlan(null);
    setError("");

    try {
      const response = await fetch("/api/ai/video-plan", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ script, format }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Video planning failed");
      }

      setPlan(data.plan);
    } catch (err: any) {
      setError(err.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#070b16] text-white p-5">
      <div className="max-w-3xl mx-auto pt-8">
        <h1 className="text-3xl font-bold text-cyan-400">
          LIGHT X TECH
        </h1>

        <p className="text-gray-400 mt-2">
          AI Video Planner — Scene Generator
        </p>

        <textarea
          value={script}
          onChange={(e) => setScript(e.target.value)}
          placeholder="Paste your generated video script here..."
          maxLength={20000}
          className="w-full h-64 mt-8 p-4 rounded-xl bg-[#111827] border border-gray-700 outline-none"
        />

        <select
          value={format}
          onChange={(e) => setFormat(e.target.value)}
          className="w-full mt-4 p-4 rounded-xl bg-[#111827] border border-gray-700"
        >
          <option value="short">YouTube Short (9:16)</option>
          <option value="long">Long Video (16:9)</option>
        </select>

        <button
          onClick={generatePlan}
          disabled={loading || !script.trim()}
          className="w-full mt-4 p-4 rounded-xl bg-cyan-500 text-black font-bold disabled:opacity-50"
        >
          {loading ? "CREATING VIDEO PLAN..." : "GENERATE VIDEO PLAN"}
        </button>

        {error && (
          <div className="mt-6 p-4 rounded-xl bg-red-950 text-red-300">
            {error}
          </div>
        )}

        {plan && (
          <div className="mt-8 space-y-5">
            <div className="p-5 rounded-xl bg-[#111827] border border-cyan-900">
              <h2 className="text-xl font-bold text-cyan-400">
                {plan.videoTitle}
              </h2>
              <p className="text-gray-400 mt-2">
                Format: {plan.format} | Ratio: {plan.aspectRatio}
              </p>
              <p className="text-gray-400">
                Duration: {plan.totalDurationSeconds} seconds
              </p>
            </div>

            {plan.scenes?.map((scene: any) => (
              <div
                key={scene.sceneNumber}
                className="p-5 rounded-xl bg-[#111827] border border-gray-700"
              >
                <h3 className="text-lg font-bold text-cyan-400">
                  Scene {scene.sceneNumber}
                </h3>

                <p className="text-sm text-gray-400 mt-2">
                  Duration: {scene.durationSeconds}s
                </p>

                <h4 className="font-bold mt-4">Visual Prompt</h4>
                <p className="text-gray-300">{scene.visualPrompt}</p>

                <h4 className="font-bold mt-4">Narration</h4>
                <p className="text-gray-300">{scene.narration}</p>

                <h4 className="font-bold mt-4">Subtitle</h4>
                <p className="text-cyan-300">{scene.subtitle}</p>

                <p className="text-sm text-gray-500 mt-3">
                  Transition: {scene.transition}
                </p>
              </div>
            ))}

            <div className="p-5 rounded-xl bg-[#111827]">
              <p>Music: {plan.backgroundMusic}</p>
              <p className="mt-2">Editing: {plan.editingStyle}</p>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
