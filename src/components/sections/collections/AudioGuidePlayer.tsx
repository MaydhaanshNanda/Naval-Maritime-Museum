"use client";

import { useEffect, useRef, useState } from "react";
import { Play, Square, Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";

const SPEEDS = [0.75, 1, 1.5, 2] as const;

export function AudioGuidePlayer({ audioUrl, slug }: { audioUrl: string; slug: string }) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<number>(1);
  const trackedPlay = useRef(false);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = speed;
    }
  }, [speed]);

  const handlePlay = () => {
    if (!audioRef.current) return;
    audioRef.current.play();
    setPlaying(true);

    if (!trackedPlay.current) {
      trackedPlay.current = true;
      fetch(`/api/public/artifacts/${slug}/track`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ event: "audio_play" }),
      }).catch(() => {});
    }
  };

  const handleStop = () => {
    if (!audioRef.current) return;
    audioRef.current.pause();
    audioRef.current.currentTime = 0;
    setPlaying(false);
  };

  return (
    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
      <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-[var(--accent-cyan)]">
        <Volume2 className="h-4 w-4" strokeWidth={1.5} />
        <span>Audio Guide</span>
      </div>
      <audio
        ref={audioRef}
        src={audioUrl}
        onEnded={() => setPlaying(false)}
        className="mt-3 w-full"
        controls
      />
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Button type="button" size="sm" onClick={handlePlay} disabled={playing}>
          <Play className="h-3.5 w-3.5" strokeWidth={1.5} />
          Play
        </Button>
        <Button type="button" size="sm" variant="outline" onClick={handleStop}>
          <Square className="h-3.5 w-3.5" strokeWidth={1.5} />
          Stop
        </Button>
        <div className="ml-auto flex items-center gap-1.5">
          {SPEEDS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSpeed(s)}
              className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                speed === s
                  ? "border-[var(--accent-cyan)] bg-[var(--accent-cyan)]/15 text-[var(--accent-cyan)]"
                  : "border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              }`}
            >
              {s}x
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
