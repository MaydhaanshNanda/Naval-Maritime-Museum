"use client";

import { useEffect, useRef, useState } from "react";

export function HeroVideoPlaylist({ sources }: { sources: string[] }) {
  const [index, setIndex] = useState(0);
  const [failedCount, setFailedCount] = useState(0);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const currentSrc = sources[index];

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    el.load();
    el.play().catch(() => {});
  }, [currentSrc]);

  if (!currentSrc || failedCount >= sources.length) {
    return null;
  }

  const handleEnded = () => {
    if (sources.length === 1) {
      if (videoRef.current) {
        videoRef.current.currentTime = 0;
        videoRef.current.play().catch(() => {});
      }
      return;
    }
    setIndex((prev) => (prev + 1) % sources.length);
  };

  const handleError = () => {
    setFailedCount((c) => c + 1);
    if (sources.length > 1) {
      setIndex((prev) => (prev + 1) % sources.length);
    }
  };

  return (
    <video
      ref={videoRef}
      key={currentSrc}
      autoPlay
      muted
      playsInline
      preload="auto"
      onEnded={handleEnded}
      onError={handleError}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full object-cover motion-reduce:hidden"
    >
      <source src={currentSrc} type="video/mp4" />
    </video>
  );
}
