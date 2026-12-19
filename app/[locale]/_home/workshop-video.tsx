"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { LuPause, LuPlay } from "react-icons/lu";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function WorkshopVideo(props: { className?: string }) {
  const t = useTranslations("home");
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);

  // Starts once it is on screen, unless the visitor asked for less motion
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        video.play().catch(() => {});
        observer.disconnect();
      },
      { threshold: 0.35 },
    );
    observer.observe(video);
    return () => observer.disconnect();
  }, []);

  const toggle = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      video.play().catch(() => {});
    } else video.pause();
  };

  return (
    <figure className={cn("group/video relative", props.className)}>
      <div className="relative overflow-hidden rounded-[1.75rem] bg-walnut lg:rounded-[2rem]">
        <video
          ref={videoRef}
          className="aspect-video w-full object-cover"
          src="https://crayobois.s3.amazonaws.com/crayobois.mp4"
          poster="/workshop.jpg"
          preload="none"
          muted
          loop
          playsInline
          aria-label={t("videoLabel")}
          onPlay={() => {
            setIsPlaying(true);
          }}
          onPause={() => setIsPlaying(false)}
        />
        {!isPlaying && (
          <button
            type="button"
            onClick={toggle}
            aria-label={t("playVideo")}
            className="absolute inset-0 flex items-center justify-center focus-visible:outline-offset-[-6px]"
          >
            <span className="flex size-[4.25rem] items-center justify-center rounded-full border border-white/40 bg-cream/92 text-primary shadow-[0_18px_40px_-14px_rgb(0_0_0/0.65)] backdrop-blur-sm transition-transform duration-300 ease-out group-hover/video:scale-105 lg:size-[5rem]">
              <LuPlay aria-hidden className="ml-1 size-7 fill-current lg:size-8" />
            </span>
          </button>
        )}
      </div>

      {isPlaying && (
        <Button
          size="icon"
          variant="white"
          className="absolute right-4 bottom-4 size-11"
          aria-label={t("pauseVideo")}
          onClick={toggle}
        >
          <LuPause aria-hidden className="size-[18px]" />
        </Button>
      )}
    </figure>
  );
}
