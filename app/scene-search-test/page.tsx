"use client";

import { useState } from "react";

type SceneImage = {
  title: string;
  imageUrl: string;
  sourceUrl: string;
  creator: string;
  license: string;
  licenseUrl: string;
};

export default function SceneSearchTest() {
  const [prompt, setPrompt] = useState("computer technology cyber security");
  const [images, setImages] = useState<SceneImage[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function searchImages() {
    setLoading(true);
    setError("");
    setImages([]);

    try {
      const response = await fetch("/api/ai/scene-search", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ prompt }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Image search failed.");
      }

      setImages(data.images || []);

      if (!data.images?.length) {
        setError("No suitable images found. Try another search.");
      }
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
      <div className="max-w-4xl mx-auto py-10">
        <h1 className="text-3xl font-bold">LIGHT X TECH</h1>

        <p className="text-cyan-400 mt-2">
          Free AI Scene Visual Search
        </p>

        <div className="mt-8 space-y-4">
          <input
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Search scene visuals..."
            className="w-full rounded-xl bg-[#12182b] border border-gray-700 p-4 outline-none"
          />

          <button
            onClick={searchImages}
            disabled={loading || !prompt.trim()}
            className="w-full rounded-xl bg-cyan-500 text-black font-bold p-4 disabled:opacity-50"
          >
            {loading ? "Searching..." : "Search Free Images"}
          </button>

          {error && (
            <p className="rounded-xl bg-red-950 border border-red-500 p-4 text-red-300">
              {error}
            </p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {images.map((item, index) => (
              <div
                key={`${item.title}-${index}`}
                className="rounded-xl overflow-hidden bg-[#12182b] border border-gray-800"
              >
                <img
                  src={item.imageUrl}
                  alt={item.title}
                  className="w-full aspect-video object-cover"
                  loading="lazy"
                />

                <div className="p-4 space-y-2">
                  <p className="font-semibold break-words">
                    {item.title}
                  </p>

                  <p className="text-sm text-gray-400">
                    Creator: {item.creator}
                  </p>

                  <p className="text-sm text-cyan-300">
                    Licence: {item.license}
                  </p>

                  <div className="flex gap-4 text-sm">
                    <a
                      href={item.sourceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-cyan-400 underline"
                    >
                      Original Source
                    </a>

                    {item.licenseUrl && (
                      <a
                        href={item.licenseUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-cyan-400 underline"
                      >
                        Licence Details
                      </a>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}
