"use client";

import { useEffect, useState } from "react";
import {
  ArrowLeft,
  History,
  Youtube,
  ExternalLink,
  RefreshCw,
  Loader2,
  Video,
  ShieldCheck,
  AlertCircle
} from "lucide-react";

type Upload = {
  id: string;
  youtube_video_id: string;
  channel_id: string;
  title: string;
  description: string | null;
  privacy_status: string;
  upload_status: string;
  video_url: string;
  uploaded_at: string;
  created_at: string;
};

export default function HistoryPage() {
  const [uploads, setUploads] = useState<Upload[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadHistory() {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        "/api/youtube/uploads",
        { cache: "no-store" }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.error || "History load नहीं हुई"
        );
      }

      setUploads(data.uploads || []);

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong"
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadHistory();
  }, []);

  function formatDate(date: string) {
    return new Date(date).toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short"
    });
  }

  return (
    <main className="min-h-screen bg-[#070910] text-white p-5">
      <div className="max-w-5xl mx-auto">

        <div className="flex items-center justify-between mb-8">
          <a
            href="/"
            className="inline-flex items-center gap-2 text-gray-400 hover:text-white"
          >
            <ArrowLeft size={18} />
            Dashboard
          </a>

          <button
            onClick={loadHistory}
            disabled={loading}
            className="flex items-center gap-2 rounded-xl bg-purple-600/20 text-purple-300 px-4 py-2"
          >
            {loading ? (
              <Loader2 size={17} className="animate-spin" />
            ) : (
              <RefreshCw size={17} />
            )}
            Refresh
          </button>
        </div>

        <div className="flex items-center gap-4 mb-8">
          <div className="p-4 rounded-2xl bg-purple-600/20 text-purple-400">
            <History size={30} />
          </div>

          <div>
            <h1 className="text-2xl font-bold">
              Upload History
            </h1>

            <p className="text-sm text-gray-400">
              LIGHT X TECH AUTOPILOT
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 mb-8">

          <div className="rounded-2xl border border-white/10 bg-[#101522] p-5">
            <Video className="text-purple-400 mb-3" size={24} />

            <p className="text-gray-400 text-sm">
              Total Uploads
            </p>

            <h2 className="text-3xl font-bold mt-1">
              {uploads.length}
            </h2>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#101522] p-5">
            <ShieldCheck className="text-green-400 mb-3" size={24} />

            <p className="text-gray-400 text-sm">
              Private Videos
            </p>

            <h2 className="text-3xl font-bold mt-1">
              {
                uploads.filter(
                  (item) =>
                    item.privacy_status === "private"
                ).length
              }
            </h2>
          </div>

        </div>

        {error && (
          <div className="rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-red-300 flex gap-2 mb-5">
            <AlertCircle size={20} />
            {error}
          </div>
        )}

        {loading ? (
          <div className="text-center py-20 text-gray-400">
            <Loader2
              size={35}
              className="animate-spin mx-auto mb-4"
            />
            Loading Upload History...
          </div>
        ) : uploads.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-[#101522] p-12 text-center">

            <Youtube
              size={45}
              className="mx-auto text-gray-500 mb-4"
            />

            <h2 className="text-xl font-semibold mb-2">
              No Upload History
            </h2>

            <p className="text-gray-400 text-sm mb-6">
              अभी तक कोई वीडियो History में सेव नहीं हुई है।
            </p>

            <a
              href="/upload"
              className="inline-block bg-purple-600 px-6 py-3 rounded-xl font-semibold"
            >
              Upload Video
            </a>

          </div>
        ) : (
          <div className="space-y-4">

            {uploads.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl border border-white/10 bg-[#101522] p-5"
              >

                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">

                  <div className="min-w-0">

                    <h2 className="font-bold text-lg break-words">
                      {item.title}
                    </h2>

                    <p className="text-xs text-gray-500 mt-2 break-all">
                      Video ID: {item.youtube_video_id}
                    </p>

                    <p className="text-xs text-gray-500 mt-2">
                      Uploaded: {formatDate(
                        item.uploaded_at || item.created_at
                      )}
                    </p>

                  </div>

                  <div className="flex flex-wrap gap-2">

                    <span className="text-xs px-3 py-2 rounded-lg bg-green-500/10 text-green-400">
                      {item.upload_status}
                    </span>

                    <span className="text-xs px-3 py-2 rounded-lg bg-yellow-500/10 text-yellow-300">
                      {item.privacy_status.toUpperCase()}
                    </span>

                  </div>

                </div>

                {item.description && (
                  <p className="text-sm text-gray-400 mt-4 break-words">
                    {item.description}
                  </p>
                )}

                <a
                  href={
                    item.video_url ||
                    `https://www.youtube.com/watch?v=${item.youtube_video_id}`
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 mt-5 text-purple-400 hover:text-purple-300 text-sm"
                >
                  <Youtube size={18} />
                  View on YouTube
                  <ExternalLink size={15} />
                </a>

              </div>
            ))}

          </div>
        )}

      </div>
    </main>
  );
}
