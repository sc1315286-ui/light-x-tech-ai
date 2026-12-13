"use client";

import {
  useEffect,
  useMemo,
  useState,
  useCallback,
} from "react";

import type { CSSProperties } from "react";

import { Player } from "@remotion/player";
import { renderMediaOnWeb } from "@remotion/web-renderer";
import { Audio } from "@remotion/media";

import {
  AbsoluteFill,
  Img,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

/* =====================================
   TYPES
===================================== */

type VideoFormat = "short" | "long";

type SceneImage = {
  title: string;
  imageUrl: string;
  sourceUrl: string;
  mimeType?: string;
  creator: string;
  license: string;
  licenseUrl: string;
};

type Scene = {
  sceneNumber: number;
  durationSeconds: number;
  visualPrompt: string;
  narration: string;
  subtitle: string;
  transition?: string;

  imageUrl?: string;
  imageSourceUrl?: string;
  imageCreator?: string;
  imageLicense?: string;
  imageLicenseUrl?: string;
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

type VideoProps = {
  format: VideoFormat;
  scenes: Scene[];
  voiceUrl: string;
  videoTitle: string;
};

/* =====================================
   VIDEO COMPOSITION
===================================== */

function VideoComposition({
  format,
  scenes,
  voiceUrl,
  videoTitle,
}: VideoProps) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  let elapsedFrames = 0;
  let activeScene = scenes[0];
  let activeIndex = 0;

  for (let i = 0; i < scenes.length; i++) {
    const sceneFrames = Math.max(
      1,
      Math.round(scenes[i].durationSeconds * fps)
    );

    if (frame < elapsedFrames + sceneFrames) {
      activeScene = scenes[i];
      activeIndex = i;
      break;
    }

    elapsedFrames += sceneFrames;
  }

  const opacity = interpolate(
    frame - elapsedFrames,
    [0, 12, 24],
    [0.4, 1, 1],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    }
  );

  const pulse = interpolate(
    frame % 60,
    [0, 30, 60],
    [0.96, 1.04, 0.96]
  );

  return (
    <AbsoluteFill
      style={{
        backgroundColor: "#050711",
        color: "white",
        fontFamily: "Arial, sans-serif",
        overflow: "hidden",
      }}
    >
      {/* Scene Image */}

      {activeScene?.imageUrl && (
        <AbsoluteFill>
          <Img
            src={activeScene.imageUrl}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              opacity: 0.65,
              filter: "brightness(0.65)",
            }}
          />
        </AbsoluteFill>
      )}

      {/* Background */}

      <AbsoluteFill
        style={{
          background:
            "radial-gradient(circle at 50% 45%, rgba(42,70,150,0.35), transparent 60%), linear-gradient(135deg, rgba(5,7,17,0.75), rgba(15,5,35,0.85))",
        }}
      />

      {/* Neon Rings */}

      <div
        style={{
          position: "absolute",
          width: "65%",
          aspectRatio: "1",
          borderRadius: "50%",
          border: "2px solid rgba(0,180,255,0.35)",
          left: "17.5%",
          top: "17%",
          transform: `scale(${pulse})`,
          boxShadow: "0 0 60px rgba(0,150,255,0.2)",
        }}
      />

      <div
        style={{
          position: "absolute",
          width: "45%",
          aspectRatio: "1",
          borderRadius: "50%",
          border: "2px solid rgba(170,70,255,0.3)",
          left: "27.5%",
          top: "27%",
          transform: `scale(${1 / pulse})`,
        }}
      />

      {/* Main Content */}

      <AbsoluteFill
        style={{
          justifyContent: "center",
          alignItems: "center",
          padding: format === "short" ? 55 : 100,
          textAlign: "center",
          opacity,
        }}
      >
        <div
          style={{
            fontSize: format === "short" ? 28 : 38,
            letterSpacing: 8,
            color: "#55cfff",
            marginBottom: 25,
            fontWeight: 800,
          }}
        >
          LIGHT X TECH
        </div>

        <div
          style={{
            fontSize: format === "short" ? 58 : 78,
            fontWeight: 900,
            lineHeight: 1.12,
            textShadow: "0 0 30px rgba(0,150,255,0.6)",
            marginBottom: 35,
            overflowWrap: "anywhere",
          }}
        >
          {activeScene?.subtitle || videoTitle}
        </div>

        <div
          style={{
            fontSize: format === "short" ? 25 : 32,
            color: "#c5d5ee",
            maxWidth: "90%",
            lineHeight: 1.5,
          }}
        >
          {activeScene?.visualPrompt?.slice(0, 150) || ""}
        </div>

        <div
          style={{
            marginTop: 65,
            fontSize: 19,
            color: "#8ba6d9",
            letterSpacing: 3,
          }}
        >
          SCENE {activeIndex + 1} / {scenes.length}
        </div>
      </AbsoluteFill>

      {/* Footer */}

      <div
        style={{
          position: "absolute",
          bottom: 25,
          left: 0,
          right: 0,
          textAlign: "center",
          fontSize: 18,
          color: "#8c9dbb",
          letterSpacing: 5,
        }}
      >
        LIGHT X TECH • AUTOPILOT AI
      </div>

      {/* Voice */}

      {voiceUrl ? <Audio src={voiceUrl} /> : null}
    </AbsoluteFill>
  );
}

/* =====================================
   MAIN PAGE
===================================== */

export default function VideoStudioPage() {
  const [topic, setTopic] = useState("");
  const [format, setFormat] = useState<VideoFormat>("short");
  const [language, setLanguage] = useState("Hindi");
  const [voice, setVoice] = useState("Kore");

  const [scriptData, setScriptData] =
    useState<ScriptData | null>(null);

  const [plan, setPlan] = useState<VideoPlan | null>(null);

  const [voiceUrl, setVoiceUrl] = useState("");
  const [voiceDuration, setVoiceDuration] = useState(0);

  const [loading, setLoading] = useState(false);
  const [rendering, setRendering] = useState(false);
  const [progress, setProgress] = useState(0);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [imageResults, setImageResults] = useState<
    Record<number, SceneImage[]>
  >({});

  const [searchingScene, setSearchingScene] =
    useState<number | null>(null);

  const [imageErrors, setImageErrors] = useState<
    Record<number, string>
  >({});

  /* =====================================
     CLEANUP
  ===================================== */

  useEffect(() => {
    return () => {
      if (voiceUrl) {
        URL.revokeObjectURL(voiceUrl);
      }
    };
  }, [voiceUrl]);

  /* =====================================
     SYNCHRONIZED SCENES
  ===================================== */

  const synchronizedScenes = useMemo(() => {
    if (!plan?.scenes?.length) return [];

    if (!voiceDuration || voiceDuration <= 0) {
      return plan.scenes;
    }

    const fps = 30;

    const totalFrames = Math.max(
      1,
      Math.round(voiceDuration * fps)
    );

    const originalTotal = plan.scenes.reduce(
      (sum, scene) =>
        sum + Math.max(0.1, scene.durationSeconds),
      0
    );

    let allocated = 0;

    return plan.scenes.map((scene, index) => {
      let frames: number;

      if (index === plan.scenes.length - 1) {
        frames = totalFrames - allocated;
      } else {
        frames = Math.max(
          1,
          Math.floor(
            (scene.durationSeconds / originalTotal) *
              totalFrames
          )
        );
      }

      allocated += frames;

      return {
        ...scene,
        durationSeconds: frames / fps,
      };
    });
  }, [plan, voiceDuration]);

  const durationInFrames = useMemo(() => {
    if (voiceDuration > 0) {
      return Math.max(
        1,
        Math.round(voiceDuration * 30)
      );
    }

    return Math.max(
      1,
      Math.round(
        synchronizedScenes.reduce(
          (sum, scene) =>
            sum + scene.durationSeconds,
          0
        ) * 30
      )
    );
  }, [voiceDuration, synchronizedScenes]);

  const width = format === "short" ? 1080 : 1920;
  const height = format === "short" ? 1920 : 1080;

  /* =====================================
     API HELPER
  ===================================== */

  const postJSON = useCallback(
    async (url: string, body: unknown) => {
      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify(body),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || "Request failed."
        );
      }

      return data;
    },
    []
  );

  /* =====================================
     GENERATE SCRIPT
  ===================================== */

  async function generateScript() {
    if (!topic.trim()) {
      setError("Please enter a video topic.");
      return;
    }

    setLoading(true);
    setError("");
    setMessage("Generating AI script...");

    try {
      const data = await postJSON(
        "/api/ai/script",
        {
          topic,
          language,
          format,
        }
      );

      const result = data.data || data;

      setScriptData(result);
      setPlan(null);

      setImageResults({});
      setImageErrors({});

      setVoiceDuration(0);
      setVoiceUrl("");

      setMessage("AI script generated successfully.");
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
     GENERATE VIDEO PLAN
  ===================================== */

  async function generateVideoPlan() {
    if (!scriptData?.script) {
      setError("Generate a script first.");
      return;
    }

    setLoading(true);
    setError("");
    setMessage("Creating video scenes...");

    try {
      const data = await postJSON(
        "/api/ai/video-plan",
        {
          topic,
          script: scriptData.script,
          format,
          language,
        }
      );

      const result = data.data || data;

      if (!Array.isArray(result.scenes)) {
        throw new Error(
          "Invalid video plan received."
        );
      }

      setPlan(result);
      setImageResults({});
      setImageErrors({});

      setMessage(
        `${result.scenes.length} scenes created successfully.`
      );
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
     GENERATE VOICE
  ===================================== */

  async function generateVoice() {
    if (!scriptData?.script) {
      setError("Generate a script first.");
      return;
    }

    setLoading(true);
    setError("");
    setMessage("Generating AI voice...");

    try {
      const response = await fetch(
        "/api/ai/voice",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify({
            script: scriptData.script,
            voice,
            language,
          }),
        }
      );

      if (!response.ok) {
        const data = await response.json();

        throw new Error(
          data.error || "Voice generation failed."
        );
      }

      const blob = await response.blob();

      if (!blob.size) {
        throw new Error("Voice audio is empty.");
      }

      const url = URL.createObjectURL(blob);

      setVoiceUrl((oldUrl) => {
        if (oldUrl) {
          URL.revokeObjectURL(oldUrl);
        }

        return url;
      });

      setVoiceDuration(0);

      setMessage("AI voice generated successfully.");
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
     SEARCH SCENE IMAGES
  ===================================== */

  async function searchSceneImages(index: number) {
    if (!plan?.scenes[index]) return;

    const scene = plan.scenes[index];

    const prompt =
      scene.visualPrompt ||
      scene.subtitle ||
      scene.narration;

    setSearchingScene(index);
    setError("");

    setImageErrors((old) => ({
      ...old,
      [index]: "",
    }));

    try {
      const data = await postJSON(
        "/api/ai/scene-search",
        {
          prompt: prompt.slice(0, 300),
        }
      );

      setImageResults((old) => ({
        ...old,
        [index]: data.images || [],
      }));

      if (!data.images?.length) {
        setImageErrors((old) => ({
          ...old,
          [index]:
            "No suitable images found. Try another scene prompt.",
        }));
      }
    } catch (err) {
      setImageErrors((old) => ({
        ...old,
        [index]:
          err instanceof Error
            ? err.message
            : "Image search failed.",
      }));
    } finally {
      setSearchingScene(null);
    }
  }

  /* =====================================
     SELECT IMAGE
  ===================================== */

  function selectSceneImage(
    index: number,
    image: SceneImage
  ) {
    if (!plan) return;

    const updatedScenes = [...plan.scenes];

    updatedScenes[index] = {
      ...updatedScenes[index],
      imageUrl: image.imageUrl,
      imageSourceUrl: image.sourceUrl,
      imageCreator: image.creator,
      imageLicense: image.license,
      imageLicenseUrl: image.licenseUrl,
    };

    setPlan({
      ...plan,
      scenes: updatedScenes,
    });

    setMessage(
      `Image selected for Scene ${index + 1}.`
    );
  }

  /* =====================================
     IMAGE ATTRIBUTION
  ===================================== */

  const attributionText = useMemo(() => {
    if (!plan?.scenes) return "";

    return plan.scenes
      .filter((scene) => scene.imageUrl)
      .map((scene, index) => {
        return [
          `Scene ${index + 1}`,
          `Creator: ${scene.imageCreator || "Unknown"}`,
          `License: ${scene.imageLicense || "Unknown"}`,
          `Source: ${scene.imageSourceUrl || ""}`,
          `License details: ${scene.imageLicenseUrl || ""}`,
        ].join("\n");
      })
      .join("\n\n");
  }, [plan]);

  async function copyAttribution() {
    if (!attributionText) return;

    try {
      await navigator.clipboard.writeText(
        attributionText
      );

      setMessage("Image credits copied.");
    } catch {
      setError("Could not copy image credits.");
    }
  }

  /* =====================================
     EXPORT MP4 - REMOTION 4
  ===================================== */

  async function exportVideo() {
    if (!plan?.scenes?.length) {
      setError("Create a video plan first.");
      return;
    }

    if (!voiceUrl) {
      setError("Generate voice before exporting.");
      return;
    }

    setRendering(true);
    setProgress(0);
    setError("");
    setMessage("Preparing video export...");

    try {
      const props: VideoProps = {
        format,
        scenes: synchronizedScenes,
        voiceUrl,
        videoTitle:
          plan.videoTitle ||
          scriptData?.title ||
          topic,
      };

      const result = await renderMediaOnWeb({
        composition: {
          id: "light-x-tech-video",

          component: VideoComposition,

          durationInFrames,

          fps: 30,

          width,

          height,

          defaultProps: {
            format: "short",
            scenes: [],
            voiceUrl: "",
            videoTitle: "LIGHT X TECH",
          },
        },

        inputProps: props,

        videoBitrate: "medium",

        audioBitrate: "medium",

        muted: false,

        onProgress: ({ progress }) => {
          setProgress(
            Math.min(
              100,
              Math.round(progress * 100)
            )
          );
        },
      });

      const blob = await result.getBlob();

      if (!blob || blob.size === 0) {
        throw new Error(
          "Rendered video is empty."
        );
      }

      const downloadUrl =
        URL.createObjectURL(blob);

      const anchor =
        document.createElement("a");

      anchor.href = downloadUrl;

      anchor.download = `${
        (plan.videoTitle || "LIGHT-X-TECH")
          .replace(/[^a-z0-9]/gi, "-")
          .slice(0, 60)
      }.mp4`;

      document.body.appendChild(anchor);

      anchor.click();

      anchor.remove();

      setTimeout(() => {
        URL.revokeObjectURL(downloadUrl);
      }, 1000);

      setProgress(100);

      setMessage(
        "MP4 export completed successfully."
      );
    } catch (err) {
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
     STYLES
  ===================================== */

  const panel: CSSProperties = {
    background: "rgba(14,20,42,0.92)",
    border: "1px solid rgba(80,140,255,0.2)",
    borderRadius: 18,
    padding: 20,
    marginBottom: 20,
  };

  const input: CSSProperties = {
    width: "100%",
    padding: 13,
    borderRadius: 10,
    border: "1px solid #263d68",
    background: "#080e20",
    color: "white",
    outline: "none",
    marginTop: 8,
  };

  const button: CSSProperties = {
    padding: "12px 18px",
    borderRadius: 10,
    border: "1px solid #237bff",
    background:
      "linear-gradient(135deg,#1769ff,#783cff)",
    color: "white",
    fontWeight: 800,
    cursor: "pointer",
  };

  const secondaryButton: CSSProperties = {
    ...button,
    background: "#111c38",
    border: "1px solid #34578c",
  };

  /* =====================================
     RENDER UI
  ===================================== */

  return (
    <main
      style={{
        minHeight: "100vh",
        background:
          "radial-gradient(circle at top,#111d43,#050711 65%)",
        color: "white",
        padding: "25px 15px 60px",
        fontFamily: "Arial,sans-serif",
      }}
    >
      <div
        style={{
          maxWidth: 1100,
          margin: "auto",
        }}
      >
        {/* HEADER */}

        <header
          style={{
            textAlign: "center",
            marginBottom: 35,
          }}
        >
          <div
            style={{
              color: "#54caff",
              letterSpacing: 8,
              fontWeight: 900,
              fontSize: 14,
            }}
          >
            LIGHT X TECH
          </div>

          <h1
            style={{
              fontSize: 34,
              fontWeight: 900,
              margin: "15px 0 8px",
              background:
                "linear-gradient(90deg,#42cfff,#9b6cff)",
              WebkitBackgroundClip: "text",
              color: "transparent",
            }}
          >
            AI VIDEO STUDIO
          </h1>

          <p style={{ color: "#91a5ce" }}>
            Create • Narrate • Edit • Export
          </p>
        </header>

        {/* SETTINGS */}

        <section style={panel}>
          <h2>⚙️ Video Settings</h2>

          <label>Video Topic</label>

          <input
            style={input}
            value={topic}
            onChange={(e) =>
              setTopic(e.target.value)
            }
            placeholder="Enter your video topic..."
          />

          <div
            style={{
              display: "grid",
              gridTemplateColumns:
                "repeat(auto-fit,minmax(180px,1fr))",
              gap: 15,
              marginTop: 18,
            }}
          >
            <div>
              <label>Video Format</label>

              <select
                style={input}
                value={format}
                onChange={(e) =>
                  setFormat(
                    e.target.value as VideoFormat
                  )
                }
              >
                <option value="short">
                  Shorts 9:16
                </option>

                <option value="long">
                  Long Video 16:9
                </option>
              </select>
            </div>

            <div>
              <label>Language</label>

              <select
                style={input}
                value={language}
                onChange={(e) =>
                  setLanguage(e.target.value)
                }
              >
                <option>Hindi</option>
                <option>Hinglish</option>
                <option>English</option>
              </select>
            </div>

            <div>
              <label>AI Voice</label>

              <select
                style={input}
                value={voice}
                onChange={(e) =>
                  setVoice(e.target.value)
                }
              >
                <option value="Kore">Kore</option>
                <option value="Charon">Charon</option>
                <option value="Fenrir">Fenrir</option>
                <option value="Puck">Puck</option>
                <option value="Aoede">Aoede</option>
              </select>
            </div>
          </div>
        </section>

        {/* SCRIPT GENERATOR */}

        <section style={panel}>
          <h2>🤖 AI Script Generator</h2>

          <p style={{ color: "#91a5ce" }}>
            Generate a video script using AI.
          </p>

          <button
            style={button}
            onClick={generateScript}
            disabled={loading}
          >
            {loading
              ? "Generating..."
              : "Generate AI Script"}
          </button>

          {scriptData && (
            <div style={{ marginTop: 20 }}>
              <h3>{scriptData.title}</h3>

              <p style={{ color: "#a8bad9" }}>
                {scriptData.description}
              </p>

              {scriptData.hook && (
                <p>
                  <b>Hook:</b> {scriptData.hook}
                </p>
              )}

              <textarea
                style={{
                  ...input,
                  minHeight: 220,
                  resize: "vertical",
                  lineHeight: 1.6,
                }}
                value={scriptData.script}
                onChange={(e) =>
                  setScriptData({
                    ...scriptData,
                    script: e.target.value,
                  })
                }
              />

              <p style={{ color: "#91a5ce" }}>
                Tags: {scriptData.tags?.join(", ")}
              </p>
            </div>
          )}
        </section>

        {/* VIDEO PLANNER */}

        <section style={panel}>
          <h2>🎬 AI Video Planner</h2>

          <p style={{ color: "#91a5ce" }}>
            Convert your script into individual scenes.
          </p>

          <button
            style={button}
            onClick={generateVideoPlan}
            disabled={loading || !scriptData}
          >
            Generate Video Plan
          </button>

          {plan && (
            <div style={{ marginTop: 22 }}>
              <h3>{plan.videoTitle}</h3>

              {plan.scenes.map((scene, index) => (
                <div
                  key={index}
                  style={{
                    border: "1px solid #263e6a",
                    background: "#091126",
                    borderRadius: 14,
                    padding: 16,
                    marginTop: 15,
                  }}
                >
                  <h3 style={{ color: "#55caff" }}>
                    Scene {index + 1}
                  </h3>

                  <p>
                    <b>Duration:</b>{" "}
                    {scene.durationSeconds} seconds
                  </p>

                  <p>
                    <b>Subtitle:</b> {scene.subtitle}
                  </p>

                  <p style={{ color: "#a5b6d4" }}>
                    <b>Visual:</b>{" "}
                    {scene.visualPrompt}
                  </p>

                  <p style={{ color: "#a5b6d4" }}>
                    <b>Narration:</b>{" "}
                    {scene.narration}
                  </p>

                  {scene.imageUrl && (
                    <div style={{ marginTop: 15 }}>
                      <Img
                        src={scene.imageUrl}
                        style={{
                          width: "100%",
                          maxHeight: 230,
                          objectFit: "cover",
                          borderRadius: 12,
                        }}
                      />

                      <p style={{ color: "#8da7d2" }}>
                        {scene.imageCreator} •{" "}
                        {scene.imageLicense}
                      </p>
                    </div>
                  )}

                  <button
                    style={{
                      ...secondaryButton,
                      marginTop: 12,
                    }}
                    disabled={searchingScene !== null}
                    onClick={() =>
                      searchSceneImages(index)
                    }
                  >
                    {searchingScene === index
                      ? "Searching Images..."
                      : "🔎 Search Free Images"}
                  </button>

                  {imageErrors[index] && (
                    <p style={{ color: "#ff8d9c" }}>
                      {imageErrors[index]}
                    </p>
                  )}

                  {imageResults[index]?.length > 0 && (
                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns:
                          "repeat(auto-fit,minmax(130px,1fr))",
                        gap: 12,
                        marginTop: 15,
                      }}
                    >
                      {imageResults[index].map(
                        (image, imageIndex) => (
                          <div
                            key={imageIndex}
                            style={{
                              background: "#101b35",
                              border: "1px solid #2a426c",
                              padding: 8,
                              borderRadius: 12,
                            }}
                          >
                            <img
                              src={image.imageUrl}
                              alt={image.title}
                              style={{
                                width: "100%",
                                height: 105,
                                objectFit: "cover",
                                borderRadius: 8,
                              }}
                            />

                            <p
                              style={{
                                fontSize: 11,
                                color: "#a9bddd",
                                overflowWrap: "anywhere",
                              }}
                            >
                              {image.title}
                            </p>

                            <p
                              style={{
                                fontSize: 10,
                                color: "#8ca7d1",
                              }}
                            >
                              {image.license}
                            </p>

                            <button
                              style={{
                                ...button,
                                width: "100%",
                                padding: 8,
                                fontSize: 12,
                              }}
                              onClick={() =>
                                selectSceneImage(
                                  index,
                                  image
                                )
                              }
                            >
                              Use Image
                            </button>
                          </div>
                        )
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        {/* VOICE GENERATOR */}

        <section style={panel}>
          <h2>🎙️ AI Voice Generator</h2>

          <button
            style={button}
            onClick={generateVoice}
            disabled={loading || !scriptData}
          >
            Generate AI Voice
          </button>

          {voiceUrl && (
            <div style={{ marginTop: 20 }}>
              <audio
                src={voiceUrl}
                controls
                style={{ width: "100%" }}
                onLoadedMetadata={(e) => {
                  setVoiceDuration(
                    e.currentTarget.duration
                  );
                }}
              />

              <p style={{ color: "#91a5ce" }}>
                Audio Duration:{" "}
                {voiceDuration.toFixed(2)} seconds
              </p>
            </div>
          )}
        </section>

        {/* VIDEO PREVIEW */}

        {plan &&
          voiceUrl &&
          synchronizedScenes.length > 0 && (
            <section style={panel}>
              <h2>📺 Video Preview</h2>

              <div
                style={{
                  maxWidth:
                    format === "short" ? 360 : 720,
                  margin: "20px auto",
                  borderRadius: 15,
                  overflow: "hidden",
                  border: "2px solid #3159a0",
                  boxShadow:
                    "0 0 35px rgba(40,110,255,0.2)",
                }}
              >
                <Player
                  key={`${format}-${voiceUrl}-${voiceDuration}-${synchronizedScenes
                    .map((s) => s.imageUrl || "")
                    .join("|")}`}
                  component={VideoComposition}
                  inputProps={{
                    format,
                    scenes: synchronizedScenes,
                    voiceUrl,
                    videoTitle:
                      plan.videoTitle || topic,
                  }}
                  durationInFrames={durationInFrames}
                  compositionWidth={width}
                  compositionHeight={height}
                  fps={30}
                  style={{
                    width: "100%",
                    aspectRatio: `${width}/${height}`,
                  }}
                  controls
                  autoPlay={false}
                />
              </div>

              <p style={{ color: "#91a5ce" }}>
                Resolution: {width} × {height} • 30 FPS
              </p>

              <p style={{ color: "#91a5ce" }}>
                Duration:{" "}
                {(durationInFrames / 30).toFixed(2)} seconds
              </p>
            </section>
          )}

        {/* ATTRIBUTION */}

        {attributionText && (
          <section style={panel}>
            <h2>📚 Image Credits & Licenses</h2>

            <p style={{ color: "#a5b6d4" }}>
              Selected Wikimedia images may require
              attribution. Review each license and include
              required credits in your published video
              description.
            </p>

            <button
              style={secondaryButton}
              onClick={copyAttribution}
            >
              Copy Image Credits
            </button>

            <pre
              style={{
                whiteSpace: "pre-wrap",
                overflowWrap: "anywhere",
                color: "#91a5ce",
                fontSize: 12,
                marginTop: 15,
              }}
            >
              {attributionText}
            </pre>
          </section>
        )}

        {/* EXPORT */}

        <section style={panel}>
          <h2>🚀 Export Video</h2>

          <p style={{ color: "#91a5ce" }}>
            Export your composition as an MP4 video.
          </p>

          <button
            style={{
              ...button,
              width: "100%",
              padding: 16,
              fontSize: 16,
              opacity: rendering ? 0.6 : 1,
            }}
            onClick={exportVideo}
            disabled={
              rendering || !plan || !voiceUrl
            }
          >
            {rendering
              ? `Rendering ${progress}%`
              : "⬇ EXPORT MP4"}
          </button>

          {rendering && (
            <div
              style={{
                height: 9,
                background: "#172342",
                borderRadius: 20,
                marginTop: 18,
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  height: "100%",
                  width: `${progress}%`,
                  background:
                    "linear-gradient(90deg,#168cff,#a04dff)",
                  transition: "width 0.2s",
                }}
              />
            </div>
          )}
        </section>

        {/* STATUS */}

        {message && (
          <div
            style={{
              ...panel,
              color: "#64e5ad",
              borderColor: "#1d7957",
            }}
          >
            {message}
          </div>
        )}

        {error && (
          <div
            style={{
              ...panel,
              color: "#ff8295",
              borderColor: "#943b55",
            }}
          >
            {error}
          </div>
        )}

        <footer
          style={{
            textAlign: "center",
            color: "#64799f",
            marginTop: 35,
            fontSize: 12,
          }}
        >
          LIGHT X TECH AUTOPILOT AI • VIDEO STUDIO
        </footer>
      </div>
    </main>
  );
}
