"use client";

import { PauseIcon, PlayIcon } from "@radix-ui/react-icons";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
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
      { threshold: 0.3 },
    );
    observer.observe(video);
    return () => observer.disconnect();
  }, []);

  const toggle = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) video.play().catch(() => {});
    else video.pause();
  };

  return (
    <div className={cn("relative overflow-hidden rounded-sm", props.className)}>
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
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
      />
      <Button
        size="icon"
        variant="secondary"
        className="absolute bottom-3 right-3"
        aria-label={isPlaying ? t("pauseVideo") : t("playVideo")}
        onClick={toggle}
      >
        {isPlaying ? <PauseIcon /> : <PlayIcon />}
      </Button>
    </div>
  );
}
