import { useEffect, useRef, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";

export function BackgroundAudioControl() {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [muted, setMuted] = useState(false);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    audio.volume = 0.1;
    void audio.play().catch((error: unknown) => {
      if (error instanceof DOMException && error.name === "NotAllowedError") {
        audio.muted = true;
        setMuted(true);
        void audio.play().catch((playError: unknown) => {
          console.error("Background audio playback failed.", playError);
        });
        return;
      }

      console.error("Background audio playback failed.", error);
    });

    return () => audio.pause();
  }, []);

  const toggleMuted = () => {
    const audio = audioRef.current;
    const nextMuted = !muted;
    setMuted(nextMuted);

    if (audio) {
      audio.muted = nextMuted;
      if (!nextMuted) {
        void audio.play().catch((error: unknown) => {
          console.error("Background audio playback failed.", error);
        });
      }
    }
  };

  return (
    <>
      <audio
        ref={audioRef}
        src="/Civic-Voice-Web-Bg-Audio.mp3"
        loop
        preload="auto"
      />
      <button
        type="button"
        aria-label={muted ? "Unmute background audio" : "Mute background audio"}
        aria-pressed={!muted}
        onClick={toggleMuted}
        className="fixed bottom-5 right-5 z-40 inline-flex h-11 w-11 items-center justify-center rounded-full border border-[var(--rule-strong)] bg-[var(--bg)]/90 text-[var(--text)] shadow-lg backdrop-blur-sm transition-colors hover:bg-[var(--tint)]/40 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
      >
        {muted ? (
          <VolumeX className="h-5 w-5" aria-hidden="true" />
        ) : (
          <Volume2 className="h-5 w-5" aria-hidden="true" />
        )}
      </button>
    </>
  );
}
