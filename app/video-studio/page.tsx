"use client";

import { useState } from "react";
import { Player } from "@remotion/player";
import { renderMediaOnWeb } from "@remotion/web-renderer";

import {
  AbsoluteFill,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

const scenes = [
  {
    title: "WELCOME TO",
    highlight: "LIGHT X TECH",
    subtitle: "Technology की दुनिया में आपका स्वागत है।",
  },
  {
    title: "EXPLORE THE FUTURE",
    highlight: "ARTIFICIAL INTELLIGENCE",
    subtitle: "AI बदल रहा है हमारी Technology की दुनिया।",
  },
  {
    title: "LEARN • EXPLORE • CREATE",
    highlight: "TECHNOLOGY",
    subtitle: "नई तकनीक सीखिए और आगे बढ़िए।",
  },
  {
    title: "STAY CURIOUS",
    highlight: "STAY AHEAD",
    subtitle: "ऐसी ही जानकारी के लिए जुड़े रहिए।",
  },
];

type VideoProps = {
  format: "short" | "long";
};

function VideoComposition({ format }: VideoProps) {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();

  const sceneDuration = durationInFrames / scenes.length;

  const sceneIndex = Math.min(
    Math.floor(frame / sceneDuration),
    scenes.length - 1
  );

  const scene = scenes[sceneIndex];
  const localFrame = frame - sceneIndex * sceneDuration;

  const opacity = interpolate(
    localFrame,
    [0, 15, sceneDuration - 15, sceneDuration],
    [0, 1, 1, 0],
    { extrapolateRight: "clamp" }
  );

  const scale = interpolate(
    localFrame,
    [0, sceneDuration],
    [0.9, 1.08]
  );

  const pulse = 1 + Math.sin(frame / 12) * 0.025;

  return (
    <AbsoluteFill
      style={{
        background:
          "radial-gradient(circle at 50% 45%, #172554 0%, #080d1c 48%, #02040a 100%)",
        color: "white",
        fontFamily: "Arial, sans-serif",
        justifyContent: "center",
        alignItems: "center",
        overflow: "hidden",
      }}
    >
      <AbsoluteFill
        style={{
          background:
            "radial-gradient(circle at 50% 50%, rgba(0,180,255,0.18), transparent 55%)",
          transform: `scale(${pulse})`,
        }}
      />

      <div
        style={{
          position: "absolute",
          width: format === "short" ? "75%" : "45%",
          aspectRatio: "1",
          borderRadius: "50%",
          border: "1px solid rgba(0,200,255,0.25)",
          boxShadow: "0 0 60px rgba(0,150,255,0.15)",
        }}
      />

      <div
        style={{
          position: "absolute",
          width: "65%",
          aspectRatio: "1",
          borderRadius: "50%",
          border: "1px solid rgba(160,80,255,0.2)",
        }}
      />

      <div
        style={{
          position: "relative",
          zIndex: 2,
          width: "85%",
          textAlign: "center",
          opacity,
          transform: `scale(${scale})`,
        }}
      >
        <div
          style={{
            color: "#00d9ff",
            fontSize: format === "short" ? 24 : 34,
            fontWeight: 800,
            letterSpacing: 5,
            marginBottom: 25,
          }}
        >
          {scene.title}
        </div>

        <div
          style={{
            fontSize: format === "short" ? 52 : 76,
            fontWeight: 900,
            lineHeight: 1.15,
            background:
              "linear-gradient(90deg,#00e5ff,#8b5cf6,#ffffff)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
            overflowWrap: "anywhere",
          }}
        >
          {scene.highlight}
        </div>

        <div
          style={{
            marginTop: 35,
            fontSize: format === "short" ? 22 : 30,
            color: "#d1d5db",
            lineHeight: 1.5,
          }}
        >
          {scene.subtitle}
        </div>

        <div
          style={{
            margin: "45px auto 0",
            width: 90,
            height: 4,
            borderRadius: 10,
            background: "#00d9ff",
            boxShadow: "0 0 20px #00d9ff",
          }}
        />
      </div>

      <div
        style={{
          position: "absolute",
          bottom: format === "short" ? 55 : 35,
          fontSize: format === "short" ? 17 : 22,
          color: "#94a3b8",
          letterSpacing: 4,
          fontWeight: "bold",
        }}
      >
        LIGHT X TECH
      </div>

      <div
        style={{
          position: "absolute",
          top: 30,
          right: 30,
          color: "#00d9ff",
          fontSize: 16,
        }}
      >
        {String(sceneIndex + 1).padStart(2, "0")} / 04
      </div>
    </AbsoluteFill>
  );
}

export default function VideoStudio() {
  const [format, setFormat] = useState<"short" | "long">("short");
  const [rendering, setRendering] = useState(false);
  const [progress, setProgress] = useState(0);
  const [message, setMessage] = useState("");

  const width = format === "short" ? 1080 : 1920;
  const height = format === "short" ? 1920 : 1080;

  const exportVideo = async () => {
    if (rendering) return;

    setRendering(true);
    setProgress(0);
    setMessage("Preparing video...");

    try {
      const result = await renderMediaOnWeb({
        composition: {
          id: `light-x-tech-${format}`,
          component: VideoComposition,
          durationInFrames: 300,
          fps: 30,
          width,
          height,

          // FIX: Required default props
          defaultProps: {
            format,
          },
        },

        inputProps: {
          format,
        },

        videoBitrate: "medium",

        onProgress: ({ progress }) => {
          setProgress(Math.round(progress * 100));
          setMessage("Rendering video...");
        },
      });

      setMessage("Preparing MP4 download...");

      const blob = await result.getBlob();
      const url = URL.createObjectURL(blob);

      const link = document.createElement("a");

      link.href = url;
      link.download = `LIGHT-X-TECH-${format.toUpperCase()}.mp4`;

      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      setProgress(100);
      setMessage("MP4 exported successfully!");

      setTimeout(() => {
        URL.revokeObjectURL(url);
      }, 60000);

    } catch (error) {
      console.error("Video rendering error:", error);

      setMessage(
        error instanceof Error
          ? error.message
          : "Video export failed. Please try again."
      );
    } finally {
      setRendering(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#050816] text-white p-5">
      <div className="max-w-6xl mx-auto">

        <header className="mb-8">
          <h1 className="text-3xl font-black text-cyan-400">
            LIGHT X TECH
          </h1>

          <p className="text-gray-400 mt-2">
            CINEMATIC AI VIDEO STUDIO
          </p>
        </header>

        <div className="bg-[#101827] border border-cyan-900 rounded-2xl p-5">

          <h2 className="text-xl font-bold mb-5">
            Video Composition Preview
          </h2>

          <div className="flex gap-3 mb-6">

            <button
              onClick={() => setFormat("short")}
              disabled={rendering}
              className={`flex-1 p-3 rounded-xl font-bold ${
                format === "short"
                  ? "bg-cyan-500 text-black"
                  : "bg-gray-800 text-white"
              }`}
            >
              SHORTS 9:16
            </button>

            <button
              onClick={() => setFormat("long")}
              disabled={rendering}
              className={`flex-1 p-3 rounded-xl font-bold ${
                format === "long"
                  ? "bg-cyan-500 text-black"
                  : "bg-gray-800 text-white"
              }`}
            >
              LONG 16:9
            </button>

          </div>

          <div className="flex justify-center">
            <div
              style={{
                width: "100%",
                maxWidth: format === "short" ? 340 : 750,
              }}
            >
              <Player
                key={format}
                component={VideoComposition}
                inputProps={{ format }}
                durationInFrames={300}
                compositionWidth={width}
                compositionHeight={height}
                fps={30}
                controls
                autoPlay={false}
                loop
                style={{
                  width: "100%",
                  aspectRatio: `${width}/${height}`,
                  borderRadius: 12,
                  overflow: "hidden",
                }}
              />
            </div>
          </div>

          <div className="mt-6 text-center text-gray-400 text-sm">
            Resolution: {width} × {height} | FPS: 30 | Duration: 10 seconds
          </div>

          <button
            onClick={exportVideo}
            disabled={rendering}
            className="w-full mt-6 p-4 rounded-xl font-black text-lg bg-cyan-500 text-black disabled:opacity-50"
          >
            {rendering ? "RENDERING..." : "⬇ EXPORT MP4"}
          </button>

          {rendering && (
            <div className="mt-5">

              <div className="flex justify-between text-sm mb-2">
                <span>Rendering Progress</span>
                <span>{progress}%</span>
              </div>

              <div className="w-full h-3 bg-gray-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-cyan-400 transition-all"
                  style={{ width: `${progress}%` }}
                />
              </div>

            </div>
          )}

          {message && (
            <p className="mt-4 text-center text-sm text-cyan-300 break-words">
              {message}
            </p>
          )}

        </div>

        <div className="mt-6 grid grid-cols-2 gap-4">

          <div className="bg-[#101827] rounded-xl p-4">
            <p className="text-cyan-400 font-bold">VIDEO FORMAT</p>
            <p className="mt-2">Shorts + Long Videos</p>
          </div>

          <div className="bg-[#101827] rounded-xl p-4">
            <p className="text-cyan-400 font-bold">RENDER ENGINE</p>
            <p className="mt-2">Remotion Web Renderer</p>
          </div>

        </div>

        <p className="text-gray-500 text-center text-xs mt-8">
          LIGHT X TECH AUTOPILOT AI
        </p>

      </div>
    </main>
  );
}
