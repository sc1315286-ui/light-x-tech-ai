"use client";

import { useEffect, useState } from "react";

import {
  LayoutDashboard,
  Bot,
  Video,
  Youtube,
  ChartNoAxesCombined,
  Settings,
  Search,
  Bell,
  Play,
  Pause,
  Zap,
  Clock,
  Upload,
  Eye,
  Film,
  Menu,
  X,
  ArrowUpRight,
  Activity,
  Sparkles,
  CalendarDays,
  ShieldCheck,
  Cpu,
  Radio,
  Link2,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  History
} from "lucide-react";

type ChannelData = {
  id: string;
  title: string;
  description?: string;
  customUrl?: string;
  thumbnail?: string;
  country?: string;
  publishedAt?: string;
  statistics?: {
    subscribers?: string;
    hiddenSubscribers?: boolean;
    totalViews?: string;
    totalVideos?: string;
  };
};

export default function Dashboard() {
  const [active, setActive] = useState("Overview");
  const [autopilot, setAutopilot] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [connecting, setConnecting] = useState(false);

  const [channel, setChannel] = useState<ChannelData | null>(null);
  const [loadingChannel, setLoadingChannel] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [youtubeError, setYoutubeError] = useState("");

  const [youtubeStatus, setYoutubeStatus] = useState("");

  const fetchChannel = async (manual = false) => {
    if (manual) {
      setRefreshing(true);
    } else {
      setLoadingChannel(true);
    }

    setYoutubeError("");

    try {
      const response = await fetch("/api/youtube/channel", {
        method: "GET",
        cache: "no-store"
      });

      const data = await response.json();

      if (!response.ok || !data.success || !data.channel) {
        throw new Error(
          data.error || data.message || "Unable to load YouTube channel."
        );
      }

      setChannel(data.channel);
      setYoutubeStatus("connected");
    } catch (error) {
      setYoutubeError(
        error instanceof Error
          ? error.message
          : "YouTube connection failed."
      );
    } finally {
      setLoadingChannel(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);

    const status = params.get("youtube");
    const error = params.get("youtube_error");

    if (status === "connected") {
      setYoutubeStatus("connected");
    }

    if (error) {
      setYoutubeStatus("error");
      setYoutubeError(error);
    }

    fetchChannel();

    if (status || error) {
      window.history.replaceState({}, "", window.location.pathname);
    }
  }, []);

  const connectYouTube = () => {
    setConnecting(true);
    window.location.href = "/api/youtube/connect";
  };

  const navigation = [
    { name: "Overview", icon: LayoutDashboard },
    { name: "AI Autopilot", icon: Bot },
    { name: "Video Studio", icon: Video },
    { name: "AI Research", icon: Search },
    { name: "Content Planner", icon: CalendarDays },
    { name: "YouTube Manager", icon: Youtube },
    { name: "Upload History", icon: History },
    { name: "Analytics", icon: ChartNoAxesCombined },
    { name: "Settings", icon: Settings }
  ];

  const stats = [
    {
      title: "Total Videos",
      value: channel?.statistics?.totalVideos ?? "—",
      icon: Video
    },
    {
      title: "Shorts Created",
      value: "—",
      icon: Film
    },
    {
      title: "Published Videos",
      value: channel?.statistics?.totalVideos ?? "—",
      icon: Upload
    },
    {
      title: "Total Views",
      value: channel?.statistics?.totalViews
        ? Number(channel.statistics.totalViews).toLocaleString("en-IN")
        : "—",
      icon: Eye
    }
  ];

  const pipeline = [
    "Trending Topic Research",
    "AI Script Generation",
    "Voice Generation",
    "Video Production",
    "Thumbnail Creation",
    "YouTube Publishing"
  ];

  const formatNumber = (value?: string) => {
    if (!value) return "—";
    return Number(value).toLocaleString("en-IN");
  };

  return (
    <main className="min-h-screen bg-[#05070d] text-white">

      {/* SIDEBAR */}

      <aside
        className={`fixed z-50 top-0 left-0 h-screen w-[270px] bg-[#090e19] border-r border-white/[0.06] p-6 transition-transform duration-300 ${
          mobileMenu
            ? "translate-x-0"
            : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div className="flex items-center justify-between mb-12">
          <div>
            <h1 className="text-xl font-black tracking-[3px]">
              LIGHT <span className="text-blue-400">X</span> TECH
            </h1>

            <p className="text-[9px] text-gray-500 tracking-[4px] mt-2">
              AUTOPILOT AI
            </p>
          </div>

          <button
            onClick={() => setMobileMenu(false)}
            className="lg:hidden"
          >
            <X />
          </button>
        </div>

        <p className="text-[10px] text-gray-600 tracking-[3px] mb-5">
          NAVIGATION
        </p>

        <div className="space-y-2">
          {navigation.map((item) => {
            const Icon = item.icon;

            return (
              <button
                key={item.name}
                onClick={() => {
                  setMobileMenu(false);

                  if (item.name === "Upload History") {
                    window.location.href = "/history";
                    return;
                  }

                  setActive(item.name);
                }}
                className={`w-full flex items-center gap-4 px-4 py-3.5 rounded-xl text-sm transition ${
                  active === item.name
                    ? "bg-blue-500/15 text-blue-400 border border-blue-500/20"
                    : "text-gray-500 hover:text-white hover:bg-white/[0.04]"
                }`}
              >
                <Icon size={19} />

                {item.name}

                {active === item.name && (
                  <span className="ml-auto w-1.5 h-1.5 bg-blue-400 rounded-full" />
                )}
              </button>
            );
          })}
        </div>

        <div className="absolute bottom-6 left-6 right-6">
          <div className="p-4 rounded-xl bg-blue-500/[0.06] border border-blue-500/20">
            <div className="flex items-center gap-2 mb-3">
              <ShieldCheck size={17} className="text-blue-400" />
              <span className="text-xs font-bold">SYSTEM STATUS</span>
            </div>

            <p className="text-xs text-gray-500">
              Dashboard initialized
            </p>

            <div className="flex items-center gap-2 mt-3">
              <span
                className={`w-2 h-2 rounded-full ${
                  channel ? "bg-green-400" : "bg-yellow-400"
                }`}
              />

              <span
                className={`text-xs ${
                  channel ? "text-green-400" : "text-yellow-400"
                }`}
              >
                {channel ? "YouTube API Connected" : "Checking backend"}
              </span>
            </div>
          </div>

          <p className="text-center text-[9px] text-gray-700 mt-5">
            LIGHT X TECH © 2026
          </p>
        </div>
      </aside>

      {/* MOBILE OVERLAY */}

      {mobileMenu && (
        <div
          onClick={() => setMobileMenu(false)}
          className="fixed inset-0 bg-black/70 z-40 lg:hidden"
        />
      )}

      {/* MAIN */}

      <section className="lg:ml-[270px] min-h-screen p-4 md:p-8">

        {/* HEADER */}

        <header className="flex items-center justify-between mb-10">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setMobileMenu(true)}
              className="lg:hidden p-2 rounded-lg bg-white/5"
            >
              <Menu />
            </button>

            <div>
              <p className="text-[10px] text-gray-600 tracking-[3px]">
                LIGHT X TECH / CONTROL CENTER
              </p>

              <h2 className="text-xl md:text-2xl font-bold mt-1">
                {active}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button className="p-3 bg-white/[0.04] rounded-xl border border-white/[0.06]">
              <Bell size={18} />
            </button>

            <div className="hidden sm:flex items-center gap-3 p-2 rounded-xl bg-white/[0.04]">
              <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center font-bold">
                LX
              </div>

              <div>
                <p className="text-xs font-bold">LIGHT X TECH</p>
                <p className="text-[9px] text-gray-500">Channel Owner</p>
              </div>
            </div>
          </div>
        </header>

        {/* WELCOME */}

        <div className="mb-8">
          <p className="text-blue-400 text-xs tracking-[3px] mb-3">
            INTELLIGENT CONTENT AUTOMATION
          </p>

          <h1 className="text-2xl md:text-4xl font-black">
            Welcome to{" "}
            <span className="text-blue-400">Autopilot AI.</span>
          </h1>

          <p className="text-sm text-gray-500 mt-3">
            Manage your entire YouTube channel with AI.
          </p>
        </div>

        {/* YOUTUBE CONNECTION */}

        <div className="rounded-2xl border border-white/[0.07] bg-[#0b101b] p-5 md:p-6 mb-8">

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">

            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-red-500/10 flex items-center justify-center">
                <Youtube size={27} className="text-red-500" />
              </div>

              <div>
                <h3 className="font-bold">
                  YouTube Channel Connection
                </h3>

                <p className="text-xs text-gray-500 mt-1">
                  Connect and manage your YouTube channel.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">

              <button
                onClick={() => fetchChannel(true)}
                disabled={refreshing || loadingChannel}
                className="flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 disabled:opacity-50 text-xs font-bold"
              >
                <RefreshCw
                  size={16}
                  className={refreshing ? "animate-spin" : ""}
                />

                REFRESH
              </button>

              <button
                onClick={connectYouTube}
                disabled={connecting}
                className="flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-blue-500 hover:bg-blue-400 disabled:opacity-50 text-white text-xs font-bold transition"
              >
                <Link2 size={16} />

                {connecting
                  ? "CONNECTING..."
                  : "CONNECT YOUTUBE"}
              </button>

            </div>
          </div>

          {/* CHANNEL DATA */}

          {loadingChannel && (
            <div className="mt-6 p-5 rounded-xl bg-white/[0.03] border border-white/[0.05] text-center">
              <RefreshCw
                className="animate-spin text-blue-400 mx-auto mb-3"
                size={24}
              />

              <p className="text-sm text-gray-400">
                Loading YouTube channel data...
              </p>
            </div>
          )}

          {channel && (
            <div className="mt-6 p-5 rounded-xl bg-green-500/[0.05] border border-green-500/20">

              <div className="flex flex-col sm:flex-row sm:items-center gap-5">

                {channel.thumbnail ? (
                  <img
                    src={channel.thumbnail}
                    alt="YouTube Channel"
                    className="w-20 h-20 rounded-2xl object-cover border border-white/10"
                  />
                ) : (
                  <div className="w-20 h-20 rounded-2xl bg-blue-500/10 flex items-center justify-center">
                    <Youtube size={35} className="text-red-400" />
                  </div>
                )}

                <div className="flex-1 min-w-0">

                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-lg md:text-xl font-black">
                      {channel.title}
                    </h3>

                    <CheckCircle2
                      size={17}
                      className="text-green-400"
                    />
                  </div>

                  <p className="text-xs text-gray-500 mt-1">
                    {channel.customUrl || "YouTube Channel"}
                  </p>

                  <p className="text-[10px] text-gray-600 mt-2 break-all">
                    Channel ID: {channel.id}
                  </p>

                  <span className="inline-flex items-center gap-2 mt-3 text-[10px] text-green-400">
                    <span className="w-2 h-2 bg-green-400 rounded-full" />
                    YOUTUBE API CONNECTED
                  </span>

                </div>

              </div>

              <div className="grid grid-cols-3 gap-3 mt-6">

                <div className="rounded-xl bg-black/20 p-4">
                  <p className="text-[10px] text-gray-500">
                    SUBSCRIBERS
                  </p>

                  <h3 className="text-xl md:text-2xl font-black mt-2">
                    {channel.statistics?.hiddenSubscribers
                      ? "Hidden"
                      : formatNumber(channel.statistics?.subscribers)}
                  </h3>
                </div>

                <div className="rounded-xl bg-black/20 p-4">
                  <p className="text-[10px] text-gray-500">
                    TOTAL VIEWS
                  </p>

                  <h3 className="text-xl md:text-2xl font-black mt-2">
                    {formatNumber(channel.statistics?.totalViews)}
                  </h3>
                </div>

                <div className="rounded-xl bg-black/20 p-4">
                  <p className="text-[10px] text-gray-500">
                    TOTAL VIDEOS
                  </p>

                  <h3 className="text-xl md:text-2xl font-black mt-2">
                    {formatNumber(channel.statistics?.totalVideos)}
                  </h3>
                </div>

              </div>

            </div>
          )}

          {!loadingChannel && !channel && (
            <div className="mt-5 p-4 rounded-xl bg-yellow-500/10 border border-yellow-500/20 flex items-start gap-3">
              <AlertCircle className="text-yellow-400" size={20} />

              <div>
                <p className="text-sm font-bold text-yellow-400">
                  YouTube Data Unavailable
                </p>

                <p className="text-xs text-gray-400 mt-1 break-words">
                  {youtubeError || "Connect your YouTube account to load channel data."}
                </p>
              </div>
            </div>
          )}

        </div>

        {/* AUTOPILOT */}

        <div className="relative overflow-hidden rounded-3xl border border-blue-500/20 bg-gradient-to-br from-[#102343] via-[#10172a] to-[#180e2d] p-6 md:p-9 mb-8">

          <div className="absolute -right-10 -top-20 w-72 h-72 bg-blue-500/10 blur-[100px]" />

          <div className="relative flex flex-col md:flex-row justify-between gap-8">

            <div>
              <div className="flex items-center gap-2 text-blue-400 mb-5">
                <Zap size={19} />

                <span className="text-[10px] tracking-[4px] font-bold">
                  AI AUTOPILOT ENGINE
                </span>
              </div>

              <h2 className="text-2xl md:text-4xl font-black leading-tight">
                Your Channel.
                <br />
                <span className="text-blue-400">Your AI Manager.</span>
              </h2>

              <p className="text-sm text-gray-400 mt-4 max-w-lg leading-7">
                Research trending topics, create original videos,
                generate thumbnails and manage your publishing workflow.
              </p>

              <div className="flex flex-wrap items-center gap-4 mt-7">

                <button
                  onClick={() => setAutopilot(!autopilot)}
                  className={`flex items-center gap-2 px-6 py-3 rounded-xl font-bold text-xs transition ${
                    autopilot
                      ? "bg-red-500/20 border border-red-500/30 text-red-400"
                      : "bg-blue-500 hover:bg-blue-400"
                  }`}
                >
                  {autopilot ? (
                    <Pause size={17} />
                  ) : (
                    <Play size={17} />
                  )}

                  {autopilot
                    ? "STOP AUTOPILOT"
                    : "ENABLE AUTOPILOT"}
                </button>

                <span className="text-xs text-gray-500">
                  Backend integration pending
                </span>
              </div>
            </div>

            <div className="flex justify-center items-center">
              <div className="relative w-36 h-36 rounded-full border border-blue-400/30 flex items-center justify-center animate-pulse">
                <div className="absolute inset-4 rounded-full border border-purple-400/40" />
                <div className="absolute inset-8 rounded-full bg-blue-500/10 blur-xl" />
                <Bot size={55} className="text-blue-400 relative" />
              </div>
            </div>

          </div>
        </div>

        {/* STATS */}

        <div className="grid grid-cols-2 xl:grid-cols-4 gap-4 mb-8">

          {stats.map((stat) => {
            const Icon = stat.icon;

            return (
              <div
                key={stat.title}
                className="bg-[#0b101b] border border-white/[0.06] rounded-2xl p-5 hover:border-blue-500/30 transition"
              >
                <div className="flex justify-between items-center">
                  <div className="p-3 bg-blue-500/10 rounded-xl text-blue-400">
                    <Icon size={20} />
                  </div>

                  <ArrowUpRight size={16} className="text-gray-600" />
                </div>

                <h3 className="text-2xl md:text-3xl font-black mt-5">
                  {stat.value}
                </h3>

                <p className="text-xs text-gray-400 mt-2">
                  {stat.title}
                </p>
              </div>
            );
          })}

        </div>

        {/* CONTENT GRID */}

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">

          <div className="xl:col-span-2 bg-[#0b101b] border border-white/[0.06] rounded-2xl p-6">

            <div className="flex items-center justify-between mb-7">
              <div>
                <h3 className="font-bold text-lg">
                  Content Pipeline
                </h3>

                <p className="text-xs text-gray-500 mt-2">
                  AI video production workflow
                </p>
              </div>

              <Sparkles className="text-blue-400" />
            </div>

            {pipeline.map((item, index) => (
              <div
                key={item}
                className="flex items-center gap-4 py-4 border-b border-white/[0.05] last:border-0"
              >
                <div className="w-9 h-9 rounded-xl bg-white/[0.04] flex items-center justify-center text-gray-500 text-xs">
                  0{index + 1}
                </div>

                <div className="flex-1">
                  <p className="text-sm font-medium">{item}</p>

                  <p className="text-[10px] text-gray-600 mt-1">
                    Waiting for backend integration
                  </p>
                </div>

                <span className="text-[9px] text-gray-600">
                  PENDING
                </span>
              </div>
            ))}

          </div>

          {/* SYSTEM MONITOR */}

          <div className="bg-[#0b101b] border border-white/[0.06] rounded-2xl p-6">

            <h3 className="font-bold text-lg mb-6">
              System Monitor
            </h3>

            {[
              { name: "AI Engine", icon: Cpu },
              { name: "Video Engine", icon: Film },
              { name: "YouTube API", icon: Youtube },
              { name: "Scheduler", icon: Clock },
              { name: "Analytics", icon: Activity },
              { name: "Live Research", icon: Radio }
            ].map((item) => {
              const Icon = item.icon;

              const isYouTube = item.name === "YouTube API";

              return (
                <div
                  key={item.name}
                  className="flex items-center justify-between py-4 border-b border-white/[0.05]"
                >
                  <div className="flex items-center gap-3">
                    <Icon size={17} className="text-gray-500" />
                    <span className="text-xs">{item.name}</span>
                  </div>

                  <span
                    className={`text-[9px] ${
                      isYouTube && channel
                        ? "text-green-400"
                        : "text-yellow-400"
                    }`}
                  >
                    {isYouTube && channel ? "CONNECTED" : "OFFLINE"}
                  </span>
                </div>
              );
            })}

            <div className="mt-7 p-4 rounded-xl bg-purple-500/[0.06] border border-purple-500/20">
              <div className="flex items-center gap-2 text-purple-400 mb-3">
                <Sparkles size={17} />

                <span className="text-xs font-bold">
                  AI ASSISTANT
                </span>
              </div>

              <p className="text-xs text-gray-500 leading-6">
                Your intelligent YouTube manager is ready for backend integration.
              </p>
            </div>

          </div>
        </div>

        {/* FOOTER */}

        <footer className="text-center text-[10px] text-gray-700 mt-12 pb-5">
          LIGHT X TECH AUTOPILOT AI • VERSION 1.0
        </footer>

      </section>
    </main>
  );
}
