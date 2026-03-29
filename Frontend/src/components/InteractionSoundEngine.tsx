import { useEffect, useRef } from "react";
import { useSoundEffects } from "../context/SoundEffectsContext";

type AudioContextCtor = typeof AudioContext;
type BrowserWindow = Window & { webkitAudioContext?: AudioContextCtor };

function getAudioCtor(): AudioContextCtor | null {
  const withWebkit = window as BrowserWindow;
  return window.AudioContext ?? withWebkit.webkitAudioContext ?? null;
}

function createEnvelope(
  gain: GainNode,
  start: number,
  attack: number,
  release: number,
  peak: number
) {
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.linearRampToValueAtTime(peak, start + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + attack + release);
}

function playHoverTone(ctx: AudioContext) {
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  osc.type = "sine";
  osc.frequency.setValueAtTime(780, now);
  osc.frequency.exponentialRampToValueAtTime(980, now + 0.05);

  const gain = ctx.createGain();
  createEnvelope(gain, now, 0.01, 0.08, 0.005);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.12);
}

function playClickTone(ctx: AudioContext) {
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(520, now);
  osc.frequency.exponentialRampToValueAtTime(290, now + 0.09);

  const gain = ctx.createGain();
  createEnvelope(gain, now, 0.006, 0.12, 0.0095);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.16);
}

function isInteractiveTarget(target: EventTarget | null): Element | null {
  if (!(target instanceof Element)) return null;
  return target.closest("button, a[href], [role='button'], input[type='button'], input[type='submit']");
}

export default function InteractionSoundEngine() {
  const { enabled } = useSoundEffects();
  const audioRef = useRef<AudioContext | null>(null);
  const lastHoverRef = useRef<Element | null>(null);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        void audioRef.current.close();
      }
      audioRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!enabled) {
      return;
    }

    const ctor = getAudioCtor();
    if (!ctor) {
      return;
    }

    const ensureAudio = async () => {
      if (!audioRef.current) {
        audioRef.current = new ctor();
      }
      if (audioRef.current.state !== "running") {
        await audioRef.current.resume();
      }
      return audioRef.current;
    };

    const onPointerOver = async (event: PointerEvent) => {
      const interactive = isInteractiveTarget(event.target);
      if (!interactive) return;
      if (lastHoverRef.current === interactive) return;
      lastHoverRef.current = interactive;

      try {
        const ctx = await ensureAudio();
        playHoverTone(ctx);
      } catch {
        // ignore browser gesture restrictions
      }
    };

    const onPointerDown = async (event: PointerEvent) => {
      const interactive = isInteractiveTarget(event.target);
      if (!interactive) return;

      try {
        const ctx = await ensureAudio();
        playClickTone(ctx);
      } catch {
        // ignore browser gesture restrictions
      }
    };

    const onPointerOut = (event: PointerEvent) => {
      const interactive = isInteractiveTarget(event.target);
      if (!interactive) return;
      if (lastHoverRef.current === interactive) {
        lastHoverRef.current = null;
      }
    };

    document.addEventListener("pointerover", onPointerOver, true);
    document.addEventListener("pointerdown", onPointerDown, true);
    document.addEventListener("pointerout", onPointerOut, true);

    return () => {
      document.removeEventListener("pointerover", onPointerOver, true);
      document.removeEventListener("pointerdown", onPointerDown, true);
      document.removeEventListener("pointerout", onPointerOut, true);
    };
  }, [enabled]);

  return null;
}
