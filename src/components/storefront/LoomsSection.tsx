"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  ChevronRight,
  Home,
  Palette,
  Pause,
  Play,
  Sparkles,
  Volume2,
  VolumeX,
} from "lucide-react";

const LOOM_STAGES = [
  { title: "SILK", sub: "Selection", icon: Sparkles },
  { title: "DESIGN", sub: "Creation", icon: Palette },
  { title: "LOOM", sub: "Weaving", icon: Sparkles },
  { title: "QUALITY", sub: "Check", icon: CheckCircle2 },
  { title: "YOUR HOME", sub: "With Love", icon: Home },
];

export function LoomsSection({ videoUrl }: { videoUrl?: string | null }) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const activeVideoUrl = videoUrl || "/videos/from-our-looms.mp4";

  function togglePlay() {
    if (!videoRef.current) {
      setIsPlaying((p) => !p);
      return;
    }
    if (videoRef.current.paused) {
      void videoRef.current.play();
      setIsPlaying(true);
    } else {
      videoRef.current.pause();
      setIsPlaying(false);
    }
  }

  function toggleMute() {
    if (videoRef.current) {
      videoRef.current.muted = !videoRef.current.muted;
    }
    setIsMuted((m) => !m);
  }

  return (
    <section className="mx-auto max-w-7xl px-4 py-12">
      <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
        {/* Left: Handloom Video/Photo with Centered Play Button matching blueprint */}
        <div className="lg:col-span-6">
          <div className="group relative overflow-hidden rounded-xl border border-[#C69A50]/45 bg-[#210607] shadow-xl">
            <video
              ref={videoRef}
              src={activeVideoUrl}
              muted={isMuted}
              loop
              playsInline
              preload="metadata"
              poster="/images/looms-weaving.jpg"
              onClick={togglePlay}
              className="aspect-[16/10] w-full cursor-pointer object-cover"
            />

            {/* Centered Translucent Play Control */}
            <button
              type="button"
              aria-label={isPlaying ? "Pause weaving story" : "Play weaving story"}
              onClick={togglePlay}
              className={`absolute left-1/2 top-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-white/60 bg-black/45 text-white backdrop-blur-xs transition hover:scale-110 hover:bg-[#350B0D] ${
                isPlaying ? "opacity-0 group-hover:opacity-100" : "opacity-100"
              }`}
            >
              {isPlaying ? <Pause className="h-6 w-6" /> : <Play className="ml-1 h-6 w-6" />}
            </button>

            <button
              type="button"
              aria-label={isMuted ? "Unmute" : "Mute"}
              onClick={toggleMute}
              className="absolute bottom-3 right-3 rounded-full bg-black/60 p-2 text-white hover:bg-[#350B0D]"
            >
              {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Right: Process Story & 5 Horizontal Step Icons matching blueprint */}
        <div className="space-y-5 lg:col-span-6">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#C69A50]">
              Our Pride
            </p>
            <h2 className="mt-1 font-heritage text-3xl font-bold uppercase text-[#350B0D] sm:text-4xl">
              From Our Looms
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#6B5650]">
              Every saree is crafted with pure silk, traditional techniques and a promise of unmatched
              quality—passing through master weavers from raw yarn to your doorstep.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 border-y border-[#C69A50]/25 py-5 text-center min-[420px]:grid-cols-3 sm:grid-cols-5 sm:gap-2">
            {LOOM_STAGES.map((st, idx) => {
              const Icon = st.icon;
              return (
                <div
                  key={st.title}
                  className={`relative flex flex-col items-center ${
                    idx === LOOM_STAGES.length - 1 ? "col-span-2 min-[420px]:col-span-1" : ""
                  }`}
                >
                  <Icon className="h-6 w-6 text-[#C69A50]" />
                  <p className="mt-2 text-[10px] font-bold uppercase tracking-wider text-[#350B0D]">
                    {st.title}
                  </p>
                  <p className="text-[10px] text-[#6B5650]">{st.sub}</p>
                  {idx < LOOM_STAGES.length - 1 && (
                    <span className="hidden sm:block absolute -right-1 top-2.5 text-[#C69A50]/50">
                      →
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          <Link
            href="/our-legacy"
            className="inline-flex items-center gap-2 rounded bg-[#350B0D] px-6 py-3 text-xs font-bold uppercase tracking-wider text-[#F8F2E9] transition hover:bg-[#210607]"
          >
            <span>Discover Our Process</span>
            <ChevronRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
