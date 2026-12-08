import { useEffect, useRef, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";

function reportPlaybackError(error: unknown) {
  if (error instanceof DOMException && error.name === "AbortError") return;
  console.error("Background audio playback failed.", error);
}

const AUDIO_MUTED_KEY = "civic_voice_audio_muted";

export function BackgroundAudioControl() {
  const audioRef = useRef<HTMLAudioElement>(null);
  const removeUnlockListenersRef = useRef<(() => void) | null>(null);
  const [muted, setMuted] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    return localStorage.getItem(AUDIO_MUTED_KEY) === "true";
  });

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const savedMuted = localStorage.getItem(AUDIO_MUTED_KEY) === "true";
    audio.volume = 0.1;
    audio.muted = savedMuted;

    const unlockAudio = (event: Event) => {
      if (
        event.target instanceof Element &&
        event.target.closest("[data-audio-control]")
      ) {
        return;
      }

      removeUnlockListenersRef.current?.();
      if (localStorage.getItem(AUDIO_MUTED_KEY) === "true") {
        return;
      }
      if (audio.muted) {
        audio.muted = false;
        setMuted(false);
      }
      if (audio.paused) {
        void audio.play().catch(reportPlaybackError);
      }
    };
    const removeUnlockListeners = () => {
      window.removeEventListener("pointerdown", unlockAudio);
      window.removeEventListener("keydown", unlockAudio);
      removeUnlockListenersRef.current = null;
    };

    if (!savedMuted) {
      window.addEventListener("pointerdown", unlockAudio);
      window.addEventListener("keydown", unlockAudio);
      removeUnlockListenersRef.current = removeUnlockListeners;
      void audio.play().catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "NotAllowedError") {
          audio.muted = true;
          setMuted(true);
          void audio.play().catch(reportPlaybackError);
          return;
        }

        reportPlaybackError(error);
      });
    }

    return () => {
      removeUnlockListeners();
      audio.pause();
    };
  }, []);

  const toggleMuted = () => {
    const audio = audioRef.current;
    const nextMuted = !muted;
    removeUnlockListenersRef.current?.();
    setMuted(nextMuted);
    localStorage.setItem(AUDIO_MUTED_KEY, String(nextMuted));

    if (audio) {
      audio.muted = nextMuted;
      if (!nextMuted) {
        void audio.play().catch(reportPlaybackError);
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
        data-audio-control
        aria-label={muted ? "Unmute background audio" : "Mute background audio"}
        aria-pressed={!muted}
        onClick={toggleMuted}
        className="mx-auto my-4 flex h-11 w-11 items-center justify-center rounded-full border border-[var(--rule-strong)] bg-[var(--bg)]/90 text-[var(--text)] shadow-lg transition-colors hover:bg-[var(--tint)]/40 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] lg:fixed lg:bottom-5 lg:right-5 lg:z-50 lg:m-0 lg:backdrop-blur-sm print:hidden"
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
