"use client";

import { useEffect, useMemo, useState } from "react";

import { Player } from "@remotion/player";
import { renderMediaOnWeb } from "@remotion/web-renderer";
import { Audio } from "@remotion/media";

import {
  AbsoluteFill,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

/* =====================================
   TYPES
===================================== */

type VideoFormat = "short" | "long";

type Scene = {
  sceneNumber: number;
  durationSeconds: number;
  visualPrompt: string;
  narration: string;
  subtitle: string;
  transition?: string;
};

type ScriptData = {
  title: string;
  description: string;
  tags: string[];
  script: string;
  hook?: string;
  estimatedDuration?: number;
};

type VideoPlan = {
  videoTitle: string;
  format: string;
  aspectRatio: string;
  scenes: Scene[];
  backgroundMusic?: string;
  editingStyle?: string;
  totalDurationSeconds?: number;
};

/* =====================================
   VIDEO COMPOSITION
===================================== */

type VideoProps = {
  format: VideoFormat;
  scenes: Scene[];
  voiceUrl: string;
  videoTitle: string;
};

function VideoComposition({
  format,
  scenes,
  voiceUrl,
  videoTitle,
}: VideoProps) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const sceneFrames = scenes.map((scene) =>
    Math.max(1, Math.round(scene.durationSeconds * fps))
  );

  let currentStart = 0;
  let sceneIndex = 0;

  for (let i = 0; i < sceneFrames.length; i++) {
    if (frame < currentStart + sceneFrames[i]) {
      sceneIndex = i;
      break;
    }

    currentStart += sceneFrames[i];
    sceneIndex = Math.min(i + 1, scenes.length - 1);
  }

  const scene = scenes[sceneIndex] || {
    sceneNumber: 1,
    durationSeconds: 5,
    visualPrompt: "",
    narration: "",
    subtitle: videoTitle,
  };

  const localFrame = frame - currentStart;
  const currentSceneDuration = sceneFrames[sceneIndex] || 150;

  const opacity = interpolate(
    localFrame,
    [
      0,
      Math.min(15, currentSceneDuration / 3),
      Math.max(16, currentSceneDuration - 15),
      currentSceneDuration,
    ],
    [0, 1, 1, 0],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    }
  );

  const scale = interpolate(
    localFrame,
    [0, currentSceneDuration],
    [0.94, 1.06],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    }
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
      {voiceUrl ? <Audio src={voiceUrl} /> : null}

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
            fontSize: format === "short" ? 23 : 34,
            fontWeight: 800,
            letterSpacing: 4,
            marginBottom: 25,
          }}
        >
          {videoTitle || "LIGHT X TECH"}
        </div>

        <div
          style={{
            fontSize: format === "short" ? 48 : 76,
            fontWeight: 900,
            lineHeight: 1.2,
            background:
              "linear-gradient(90deg,#00e5ff,#8b5cf6,#ffffff)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
            overflowWrap: "anywhere",
          }}
        >
          {scene.subtitle || scene.narration}
        </div>

        <div
          style={{
            marginTop: 35,
            fontSize: format === "short" ? 19 : 28,
            color: "#d1d5db",
            lineHeight: 1.5,
          }}
        >
          {scene.visualPrompt
            ? scene.visualPrompt.slice(0, 150)
            : "Technology • Innovation • Future"}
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
        {String(sceneIndex + 1).padStart(2, "0")} /{" "}
        {String(scenes.length).padStart(2, "0")}
      </div>
    </AbsoluteFill>
  );
}

/* =====================================
   MAIN VIDEO STUDIO
===================================== */

export default function VideoStudio() {
  const [topic, setTopic] = useState("");

  const [format, setFormat] =
    useState<VideoFormat>("short");

  const [language, setLanguage] =
    useState("Hindi + Hinglish");

  const [voice, setVoice] = useState("Charon");

  const [scriptData, setScriptData] =
    useState<ScriptData | null>(null);

  const [plan, setPlan] =
    useState<VideoPlan | null>(null);

  const [voiceUrl, setVoiceUrl] = useState("");

  const [voiceDuration, setVoiceDuration] = useState(0);

  const [loading, setLoading] = useState(false);

  const [rendering, setRendering] = useState(false);

  const [progress, setProgress] = useState(0);

  const [message, setMessage] = useState("");

  const [error, setError] = useState("");

  const width = format === "short" ? 1080 : 1920;
  const height = format === "short" ? 1920 : 1080;

  /* =====================================
     CLEAN UP AUDIO URL
  ===================================== */

  useEffect(() => {
    return () => {
      if (voiceUrl) {
        URL.revokeObjectURL(voiceUrl);
      }
    };
  }, [voiceUrl]);

  /* =====================================
     SYNCHRONIZE SCENES WITH AUDIO
  ===================================== */

  const synchronizedScenes = useMemo(() => {
    if (!plan?.scenes?.length) {
      return [];
    }

    if (!voiceDuration || voiceDuration <= 0) {
      return plan.scenes;
    }

    const fps = 30;

    const totalFrames = Math.ceil(voiceDuration * fps);

    const originalTotal = plan.scenes.reduce(
      (total, scene) =>
        total + Math.max(0.1, Number(scene.durationSeconds) || 0.1),
      0
    );

    if (originalTotal <= 0 || totalFrames < plan.scenes.length) {
      return plan.scenes;
    }

    const frameQuotas = plan.scenes.map((scene) => {
      const duration = Math.max(
        0.1,
        Number(scene.durationSeconds) || 0.1
      );

      return (duration / originalTotal) * totalFrames;
    });

    const allocatedFrames = frameQuotas.map((quota) =>
      Math.floor(quota)
    );

    let remainingFrames =
      totalFrames -
      allocatedFrames.reduce((sum, value) => sum + value, 0);

    const indexes = frameQuotas
      .map((quota, index) => ({
        index,
        remainder: quota - Math.floor(quota),
      }))
      .sort((a, b) => b.remainder - a.remainder);

    for (let i = 0; i < remainingFrames; i++) {
      allocatedFrames[indexes[i % indexes.length].index]++;
    }

    return plan.scenes.map((scene, index) => ({
      ...scene,
      durationSeconds: allocatedFrames[index] / fps,
    }));
  }, [plan, voiceDuration]);

  /* =====================================
     VIDEO DURATION
  ===================================== */

  const durationInFrames = useMemo(() => {
    if (voiceDuration > 0) {
      return Math.max(1, Math.ceil(voiceDuration * 30));
    }

    if (!plan?.scenes?.length) {
      return 300;
    }

    return Math.max(
      1,
      synchronizedScenes.reduce(
        (total, scene) =>
          total + Math.round(scene.durationSeconds * 30),
        0
      )
    );
  }, [plan, voiceDuration, synchronizedScenes]);

  /* =====================================
     STEP 1: GENERATE SCRIPT
  ===================================== */

  async function generateScript() {
    if (!topic.trim()) {
      setError("Please enter a video topic.");
      return;
    }

    setLoading(true);
    setError("");
    setMessage("Generating AI script...");

    setScriptData(null);
    setPlan(null);

    if (voiceUrl) {
      URL.revokeObjectURL(voiceUrl);
      setVoiceUrl("");
    }

    setVoiceDuration(0);

    try {
      const response = await fetch("/api/ai/script", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          topic,
          format,
          language,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.error || "Script generation failed."
        );
      }

      if (!data.script?.script) {
        throw new Error("AI returned an invalid script.");
      }

      setScriptData(data.script);

      setMessage("AI script generated successfully!");

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Script generation failed."
      );
    } finally {
      setLoading(false);
    }
  }

  /* =====================================
     STEP 2: GENERATE VIDEO PLAN
  ===================================== */

  async function generateVideoPlan() {
    if (!scriptData?.script) {
      setError("Generate a script first.");
      return;
    }

    setLoading(true);
    setError("");
    setMessage("Generating AI scenes...");

    setPlan(null);

    try {
      const response = await fetch("/api/ai/video-plan", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          script: scriptData.script,
          format,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.error || "Video planning failed."
        );
      }

      if (
        !data.plan?.scenes ||
        !Array.isArray(data.plan.scenes) ||
        data.plan.scenes.length === 0
      ) {
        throw new Error("No scenes returned by AI.");
      }

      const validScenes = data.plan.scenes.filter(
        (scene: Scene) =>
          typeof scene.narration === "string" &&
          Number(scene.durationSeconds) > 0
      );

      if (!validScenes.length) {
        throw new Error("AI returned invalid scenes.");
      }

      setPlan({
        ...data.plan,
        scenes: validScenes,
      });

      setMessage("AI video plan generated successfully!");

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Video planning failed."
      );
    } finally {
      setLoading(false);
    }
  }

  /* =====================================
     STEP 3: GENERATE AI VOICE
  ===================================== */

  async function generateVoice() {
    if (!scriptData?.script) {
      setError("Generate a script first.");
      return;
    }

    setLoading(true);
    setError("");
    setMessage("Generating AI narration...");

    setVoiceDuration(0);

    if (voiceUrl) {
      URL.revokeObjectURL(voiceUrl);
      setVoiceUrl("");
    }

    try {
      const response = await fetch("/api/ai/voice", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          script: scriptData.script,
          voice,
        }),
      });

      if (!response.ok) {
        let errorMessage = "Voice generation failed.";

        try {
          const data = await response.json();
          errorMessage = data.error || errorMessage;
        } catch {
          // Default error.
        }

        throw new Error(errorMessage);
      }

      const audioBlob = await response.blob();

      if (!audioBlob.size) {
        throw new Error("Generated audio is empty.");
      }

      const url = URL.createObjectURL(audioBlob);

      setVoiceUrl(url);

      setMessage(
        "AI narration generated. Loading audio duration..."
      );

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Voice generation failed."
      );
    } finally {
      setLoading(false);
    }
  }

  /* =====================================
     STEP 4: EXPORT MP4
  ===================================== */

  async function exportVideo() {
    if (rendering) return;

    if (!plan?.scenes?.length) {
      setError("Generate video scenes first.");
      return;
    }

    if (!voiceUrl || !voiceDuration) {
      setError("Wait for audio duration to load first.");
      return;
    }

    if (!synchronizedScenes.length) {
      setError("Synchronized scenes are not ready.");
      return;
    }

    setRendering(true);
    setProgress(0);
    setError("");
    setMessage("Preparing synchronized video export...");

    try {
      const videoProps: VideoProps = {
        format,
        scenes: synchronizedScenes,
        voiceUrl,
        videoTitle: plan.videoTitle || "LIGHT X TECH",
      };

      const result = await renderMediaOnWeb({
        composition: {
          id: `light-x-tech-${format}`,

          component: VideoComposition,

          durationInFrames,

          fps: 30,

          width,

          height,

          defaultProps: videoProps,
        },

        inputProps: videoProps,

        videoBitrate: "medium",

        audioBitrate: "medium",

        muted: false,

        onProgress: ({ progress }) => {
          setProgress(Math.round(progress * 100));
          setMessage("Rendering synchronized video and narration...");
        },
      });

      setMessage("Preparing MP4 download...");

      const blob = await result.getBlob();

      if (!blob.size) {
        throw new Error("MP4 file is empty.");
      }

      const url = URL.createObjectURL(blob);

      const link = document.createElement("a");

      link.href = url;

      link.download =
        `LIGHT-X-TECH-${format.toUpperCase()}.mp4`;

      document.body.appendChild(link);

      link.click();

      document.body.removeChild(link);

      setProgress(100);

      setMessage("Synchronized MP4 exported successfully!");

      setTimeout(() => {
        URL.revokeObjectURL(url);
      }, 60000);

    } catch (err) {
      console.error("Video rendering error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Video export failed."
      );

    } finally {
      setRendering(false);
    }
  }

  /* =====================================
     UI
  ===================================== */

  return (
    <main className="min-h-screen bg-[#050816] text-white p-5">

      <div className="max-w-6xl mx-auto">

        {/* HEADER */}

        <header className="mb-8">
          <h1 className="text-3xl font-black text-cyan-400">
            LIGHT X TECH
          </h1>

          <p className="text-gray-400 mt-2">
            CINEMATIC AI VIDEO STUDIO
          </p>
        </header>

        {/* VIDEO SETTINGS */}

        <section className="bg-[#101827] border border-cyan-900 rounded-2xl p-5 mb-6">

          <h2 className="text-xl font-bold mb-5">
            Video Settings
          </h2>

          <label className="block text-sm text-gray-400 mb-2">
            Video Topic
          </label>

          <textarea
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="Example: What is Artificial Intelligence?"
            maxLength={500}
            className="w-full h-24 p-4 rounded-xl bg-[#080d1c] border border-gray-700 outline-none"
          />

          <div className="grid grid-cols-2 gap-3 mt-4">

            <button
              onClick={() => setFormat("short")}
              disabled={loading || rendering}
              className={`p-3 rounded-xl font-bold ${
                format === "short"
                  ? "bg-cyan-500 text-black"
                  : "bg-gray-800"
              }`}
            >
              SHORTS 9:16
            </button>

            <button
              onClick={() => setFormat("long")}
              disabled={loading || rendering}
              className={`p-3 rounded-xl font-bold ${
                format === "long"
                  ? "bg-cyan-500 text-black"
                  : "bg-gray-800"
              }`}
            >
              LONG 16:9
            </button>

          </div>

          <label className="block text-sm text-gray-400 mt-5 mb-2">
            Language
          </label>

          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            className="w-full p-3 rounded-xl bg-[#080d1c] border border-gray-700"
          >
            <option>Hindi + Hinglish</option>
            <option>Hindi</option>
            <option>English</option>
          </select>

          <label className="block text-sm text-gray-400 mt-5 mb-2">
            AI Voice
          </label>

          <select
            value={voice}
            onChange={(e) => setVoice(e.target.value)}
            className="w-full p-3 rounded-xl bg-[#080d1c] border border-gray-700"
          >
            <option value="Charon">Charon</option>
            <option value="Kore">Kore</option>
            <option value="Fenrir">Fenrir</option>
            <option value="Puck">Puck</option>
            <option value="Aoede">Aoede</option>
          </select>

        </section>

        {/* AI SCRIPT */}

        <section className="bg-[#101827] border border-gray-800 rounded-2xl p-5 mb-6">

          <h2 className="text-xl font-bold text-cyan-400">
            01 — AI Script Generator
          </h2>

          <button
            onClick={generateScript}
            disabled={loading || rendering || !topic.trim()}
            className="w-full mt-5 p-4 rounded-xl bg-cyan-500 text-black font-black disabled:opacity-50"
          >
            GENERATE AI SCRIPT
          </button>

          {scriptData && (
            <div className="mt-5">

              <h3 className="font-bold text-lg">
                {scriptData.title}
              </h3>

              <p className="text-gray-400 mt-2">
                {scriptData.description}
              </p>

              {scriptData.hook && (
                <p className="mt-4 text-cyan-300">
                  Hook: {scriptData.hook}
                </p>
              )}

              <div className="mt-4 p-4 bg-[#080d1c] rounded-xl whitespace-pre-wrap leading-7">
                {scriptData.script}
              </div>

              {scriptData.tags?.length > 0 && (
                <p className="mt-4 text-sm text-gray-400">
                  Tags: {scriptData.tags.join(", ")}
                </p>
              )}

            </div>
          )}

        </section>

        {/* VIDEO PLANNER */}

        <section className="bg-[#101827] border border-gray-800 rounded-2xl p-5 mb-6">

          <h2 className="text-xl font-bold text-cyan-400">
            02 — AI Scene Planner
          </h2>

          <button
            onClick={generateVideoPlan}
            disabled={loading || rendering || !scriptData}
            className="w-full mt-5 p-4 rounded-xl bg-purple-500 text-white font-black disabled:opacity-50"
          >
            GENERATE VIDEO SCENES
          </button>

          {plan && (
            <div className="mt-5">

              <h3 className="font-bold text-lg">
                {plan.videoTitle}
              </h3>

              <p className="text-gray-400 mt-2">
                Format: {plan.format}
              </p>

              <p className="text-gray-400">
                Scenes: {synchronizedScenes.length}
              </p>

              <p className="text-gray-400">
                Duration: {durationInFrames / 30} seconds
              </p>

              {synchronizedScenes.map((scene, index) => (
                <div
                  key={index}
                  className="mt-4 p-4 bg-[#080d1c] rounded-xl"
                >

                  <h4 className="font-bold text-cyan-300">
                    Scene {scene.sceneNumber || index + 1}
                  </h4>

                  <p className="text-sm text-gray-400 mt-2">
                    Duration: {scene.durationSeconds.toFixed(2)}s
                  </p>

                  <p className="mt-3">
                    {scene.subtitle}
                  </p>

                  <p className="mt-3 text-gray-400 text-sm">
                    {scene.narration}
                  </p>

                  <p className="mt-3 text-purple-300 text-sm">
                    Visual: {scene.visualPrompt}
                  </p>

                </div>
              ))}

            </div>
          )}

        </section>

        {/* AI VOICE */}

        <section className="bg-[#101827] border border-gray-800 rounded-2xl p-5 mb-6">

          <h2 className="text-xl font-bold text-cyan-400">
            03 — AI Voice Generator
          </h2>

          <button
            onClick={generateVoice}
            disabled={loading || rendering || !scriptData}
            className="w-full mt-5 p-4 rounded-xl bg-purple-500 text-white font-black disabled:opacity-50"
          >
            GENERATE AI NARRATION
          </button>

          {voiceUrl && (
            <div className="mt-5">

              <p className="text-green-400 font-bold mb-3">
                Voice Generated Successfully
              </p>

              <audio
                key={voiceUrl}
                src={voiceUrl}
                controls
                preload="metadata"
                onLoadedMetadata={(event) => {
                  const duration = event.currentTarget.duration;

                  if (
                    Number.isFinite(duration) &&
                    duration > 0
                  ) {
                    setVoiceDuration(duration);
                    setMessage(
                      "Audio loaded. Video timing synchronized!"
                    );
                  }
                }}
                onError={() => {
                  setError(
                    "Audio metadata could not be loaded. Please check the audio format."
                  );
                }}
                className="w-full"
              />

              {voiceDuration > 0 ? (
                <p className="text-cyan-300 text-sm mt-3">
                  Audio Duration: {voiceDuration.toFixed(2)} seconds
                </p>
              ) : (
                <p className="text-yellow-300 text-sm mt-3">
                  Loading audio duration...
                </p>
              )}

            </div>
          )}

        </section>

        {/* VIDEO PREVIEW */}

        <section className="bg-[#101827] border border-cyan-900 rounded-2xl p-5 mb-6">

          <h2 className="text-xl font-bold mb-5">
            04 — Video Composition Preview
          </h2>

          <div className="flex justify-center">

            <div
              style={{
                width: "100%",
                maxWidth: format === "short" ? 340 : 750,
              }}
            >

              <Player
                key={`${format}-${plan?.scenes.length || 0}-${voiceUrl}-${voiceDuration}`}
                component={VideoComposition}
                inputProps={{
                  format,
                  scenes: synchronizedScenes,
                  voiceUrl,
                  videoTitle:
                    plan?.videoTitle || "LIGHT X TECH",
                }}
                durationInFrames={durationInFrames}
                compositionWidth={width}
                compositionHeight={height}
                fps={30}
                controls
                style={{
                  width: "100%",
                  aspectRatio: `${width}/${height}`,
                  borderRadius: 12,
                  overflow: "hidden",
                }}
              />

            </div>

          </div>

          <div className="mt-5 text-center text-gray-400 text-sm">
            Resolution: {width} × {height}
            {" | "}FPS: 30
            {" | "}Duration: {(durationInFrames / 30).toFixed(2)}s
          </div>

          <button
            onClick={exportVideo}
            disabled={
              rendering ||
              loading ||
              !plan ||
              !voiceUrl ||
              !voiceDuration
            }
            className="w-full mt-6 p-4 rounded-xl font-black text-lg bg-cyan-500 text-black disabled:opacity-50"
          >
            {rendering
              ? "RENDERING VIDEO..."
              : "⬇ EXPORT SYNCHRONIZED AI VIDEO MP4"}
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
                  style={{
                    width: `${progress}%`,
                  }}
                />

              </div>

            </div>
          )}

        </section>

        {/* STATUS */}

        {message && (
          <div className="mt-5 p-4 rounded-xl bg-green-950 text-green-300 text-center break-words">
            {message}
          </div>
        )}

        {error && (
          <div className="mt-5 p-4 rounded-xl bg-red-950 text-red-300 text-center break-words">
            {error}
          </div>
        )}

        {/* FOOTER */}

        <p className="text-gray-500 text-center text-xs mt-8">
          LIGHT X TECH AUTOPILOT AI
        </p>

      </div>

    </main>
  );
}
