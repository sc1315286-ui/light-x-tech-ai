"use client";

import { useRef, useState } from "react";
import {
  Upload,
  Video,
  CheckCircle,
  AlertCircle,
  Loader2,
  ArrowLeft
} from "lucide-react";

export default function UploadPage() {
  const fileRef = useRef<HTMLInputElement>(null);

  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [tags, setTags] = useState("");
  const [progress, setProgress] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");
  const [videoUrl, setVideoUrl] = useState("");

  async function startUpload() {
    if (!file) {
      setMessage("पहले वीडियो चुनें।");
      return;
    }

    if (!title.trim()) {
      setMessage("वीडियो का Title लिखें।");
      return;
    }

    if (file.size > 4 * 1024 * 1024) {
      setMessage("Testing के लिए वीडियो 4 MB से छोटी होनी चाहिए।");
      return;
    }

    const videoTags = tags
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean);

    if (videoTags.length > 30) {
      setMessage("Maximum 30 tags allowed.");
      return;
    }

    setUploading(true);
    setProgress(0);
    setVideoUrl("");
    setMessage("Upload session बनाया जा रहा है...");

    try {
      const sessionResponse = await fetch(
        "/api/youtube/upload/session",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            title: title.trim(),
            description,
            tags: videoTags,
            fileSize: file.size,
            mimeType: file.type || "video/mp4"
          })
        }
      );

      const sessionData = await sessionResponse.json();

      if (!sessionResponse.ok || !sessionData.success) {
        throw new Error(
          sessionData.error || "Upload session failed"
        );
      }

      if (
        typeof sessionData.uploadUrl !== "string" ||
        !sessionData.uploadUrl.startsWith(
          "https://www.googleapis.com/"
        )
      ) {
        throw new Error("Invalid upload session");
      }

      setMessage("YouTube पर वीडियो upload हो रही है...");

      const formData = new FormData();

      formData.append("file", file);
      formData.append("uploadUrl", sessionData.uploadUrl);

      // Metadata for Upload History
      formData.append("title", title.trim());
      formData.append("description", description);
      formData.append("tags", JSON.stringify(videoTags));
      formData.append("privacyStatus", "private");

      const result = await new Promise<any>((resolve, reject) => {
        const xhr = new XMLHttpRequest();

        xhr.open(
          "POST",
          "/api/youtube/upload/proxy",
          true
        );

        xhr.upload.onprogress = (event) => {
          if (event.lengthComputable) {
            setProgress(
              Math.round((event.loaded / event.total) * 100)
            );
          }
        };

        xhr.onload = () => {
          let data: any;

          try {
            data = JSON.parse(xhr.responseText);
          } catch {
            reject(new Error("Invalid server response"));
            return;
          }

          if (
            xhr.status >= 200 &&
            xhr.status < 300 &&
            data.success
          ) {
            resolve(data);
          } else {
            reject(
              new Error(
                data.error || `Upload failed (${xhr.status})`
              )
            );
          }
        };

        xhr.onerror = () => {
          reject(new Error("Network error while contacting upload server"));
        };

        xhr.onabort = () => {
          reject(new Error("Upload cancelled"));
        };

        xhr.send(formData);
      });

      if (!result.videoId) {
        throw new Error("YouTube Video ID missing");
      }

      setProgress(100);

      setVideoUrl(
        result.videoUrl ||
        `https://www.youtube.com/watch?v=${result.videoId}`
      );

      setMessage(
        "वीडियो सफलतापूर्वक YouTube पर upload हो गई और History सेव हो गई!"
      );

    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Upload failed"
      );
    } finally {
      setUploading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#070910] text-white p-5">
      <div className="max-w-2xl mx-auto">

        <a
          href="/"
          className="inline-flex items-center gap-2 text-gray-400 mb-8"
        >
          <ArrowLeft size={18} />
          Dashboard
        </a>

        <div className="mb-8">
          <div className="flex items-center gap-3 mb-3">
            <div className="p-3 rounded-xl bg-purple-600/20 text-purple-400">
              <Video size={25} />
            </div>

            <div>
              <h1 className="text-2xl font-bold">
                YouTube Upload
              </h1>
              <p className="text-gray-400 text-sm">
                LIGHT X TECH AUTOPILOT
              </p>
            </div>
          </div>

          <p className="text-gray-400 text-sm">
            अपनी वीडियो चुनें और YouTube पर upload करें।
          </p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#101522] p-5 space-y-5">

          <div>
            <label className="block text-sm text-gray-300 mb-2">
              Video File
            </label>

            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={uploading}
              className="w-full border-2 border-dashed border-purple-500/40 rounded-xl p-8 flex flex-col items-center gap-3"
            >
              <Upload size={32} className="text-purple-400" />

              <span className="font-medium">
                {file ? file.name : "Choose Video"}
              </span>

              <span className="text-xs text-gray-500">
                Maximum 4 MB for this test
              </span>
            </button>

            <input
              ref={fileRef}
              type="file"
              accept="video/*"
              hidden
              onChange={(event) => {
                const selected = event.target.files?.[0] || null;
                setFile(selected);
                setMessage("");
                setProgress(0);
                setVideoUrl("");
              }}
            />

            {file && (
              <p className="text-xs text-gray-400 mt-2">
                Size: {(file.size / (1024 * 1024)).toFixed(2)} MB
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm text-gray-300 mb-2">
              Video Title
            </label>

            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={100}
              disabled={uploading}
              placeholder="Enter video title"
              className="w-full bg-[#080d18] border border-white/10 rounded-xl p-3 outline-none"
            />
          </div>

          <div>
            <label className="block text-sm text-gray-300 mb-2">
              Description
            </label>

            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={5000}
              disabled={uploading}
              rows={5}
              placeholder="Write video description..."
              className="w-full bg-[#080d18] border border-white/10 rounded-xl p-3 outline-none resize-y"
            />
          </div>

          <div>
            <label className="block text-sm text-gray-300 mb-2">
              Tags
            </label>

            <input
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              disabled={uploading}
              placeholder="technology, AI, tutorials"
              className="w-full bg-[#080d18] border border-white/10 rounded-xl p-3 outline-none"
            />
          </div>

          <div className="rounded-xl bg-yellow-500/10 border border-yellow-500/20 p-3 text-sm text-yellow-300">
            Privacy: PRIVATE — वीडियो सार्वजनिक नहीं होगी।
          </div>

          {uploading && (
            <div>
              <div className="flex justify-between text-sm mb-2">
                <span className="text-gray-400">
                  Upload Progress
                </span>
                <span>{progress}%</span>
              </div>

              <div className="h-2 bg-gray-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-purple-500 transition-all"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}

          {message && (
            <div className="flex gap-2 items-start text-sm break-words">
              {videoUrl ? (
                <CheckCircle className="text-green-400 shrink-0" />
              ) : uploading ? (
                <Loader2 className="animate-spin text-purple-400 shrink-0" />
              ) : (
                <AlertCircle className="text-yellow-400 shrink-0" />
              )}

              <span>{message}</span>
            </div>
          )}

          {videoUrl && (
            <a
              href={videoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="block text-center text-green-400 underline break-all"
            >
              View Uploaded Video
            </a>
          )}

          <button
            onClick={startUpload}
            disabled={uploading || !file || !title.trim()}
            className="w-full rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-40 py-4 font-bold flex items-center justify-center gap-2"
          >
            {uploading ? (
              <>
                <Loader2 className="animate-spin" size={18} />
                Uploading...
              </>
            ) : (
              <>
                <Upload size={18} />
                Upload to YouTube
              </>
            )}
          </button>

        </div>
      </div>
    </main>
  );
}
