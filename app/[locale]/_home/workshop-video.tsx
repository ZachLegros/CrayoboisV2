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
  const [started, setStarted] = useState(false);

  // Starts once it is on screen, unless the visitor asked for less motion
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        video
          .play()
          .then(() => setStarted(true))
          .catch(() => {});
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
      video
        .play()
        .then(() => setStarted(true))
        .catch(() => {});
    } else video.pause();
  };

  return (
    <figure className={cn("group/video relative", props.className)}>
      {/* Warm offset block behind the frame, like a print mounted on board */}
      <div
        aria-hidden
        className="absolute -inset-3 -z-10 translate-x-3 translate-y-3 rounded-[2rem] bg-ring/10 lg:-inset-4 lg:translate-x-5 lg:translate-y-5 lg:rounded-[2.4rem]"
      />
      <div className="relative overflow-hidden rounded-[1.75rem] border border-walnut/10 bg-walnut shadow-[0_30px_60px_-30px_rgb(34_26_20/0.65)] lg:rounded-[2rem]">
        <video
          ref={videoRef}
          className="aspect-video w-full scale-[1.01] object-cover transition-transform duration-[1200ms] ease-out group-hover/video:scale-[1.035]"
          src="https://crayobois.s3.amazonaws.com/crayobois.mp4"
          poster="/workshop.jpg"
          preload="none"
          muted
          loop
          playsInline
          aria-label={t("videoLabel")}
          onPlay={() => {
            setIsPlaying(true);
            setStarted(true);
          }}
          onPause={() => setIsPlaying(false)}
        />
        {/* Soft vignette for contrast under the badge and button */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-walnut/55 via-transparent to-walnut/15"
        />

        {/* Floating kicker badge */}
        <div className="pointer-events-none absolute top-4 left-4 flex items-center gap-2 rounded-full border border-white/15 bg-walnut/55 px-3.5 py-1.5 text-[11px] font-semibold tracking-wide text-walnut-foreground uppercase backdrop-blur-md">
          <span className="relative flex size-2">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-amber opacity-60" />
            <span className="relative inline-flex size-2 rounded-full bg-amber" />
          </span>
          {t("workshopKicker")}
        </div>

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

      <div className="relative z-10 mt-7 flex items-end justify-between gap-4 lg:mt-9">
        <figcaption className="flex items-center gap-2.5 text-sm text-muted-foreground">
          <span aria-hidden className="h-px w-6 bg-ring" />
          {started ? t("videoCaption") : t("videoPosterCaption")}
        </figcaption>
        <Button
          size="icon"
          variant="outline"
          className="size-11 shrink-0"
          aria-label={isPlaying ? t("pauseVideo") : t("playVideo")}
          onClick={toggle}
        >
          {isPlaying ? (
            <LuPause aria-hidden className="size-[18px]" />
          ) : (
            <LuPlay aria-hidden className="size-[18px]" />
          )}
        </Button>
      </div>
    </figure>
  );
}
