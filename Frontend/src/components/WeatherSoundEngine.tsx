import { useEffect, useRef } from "react";
import { useSoundEffects } from "../context/SoundEffectsContext";
import { useTheme } from "../context/ThemeContext";
import { useWeatherMode, type WeatherMode } from "../context/WeatherContext";

type AudioContextCtor = typeof AudioContext;
type StoppableNode = AudioNode & { stop?: (when?: number) => void };
type WeatherPeriod = "day" | "night";

let sharedNoiseBuffer: AudioBuffer | null = null;
const MASTER_ACTIVE_GAIN = 0.22;

function randomBetween(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function getAudioCtor(): AudioContextCtor | null {
  const withWebkit = window as Window & { webkitAudioContext?: AudioContextCtor };
  return window.AudioContext ?? withWebkit.webkitAudioContext ?? null;
}

async function ensureContextRunning(ctx: AudioContext): Promise<boolean> {
  const initialState: AudioContextState = ctx.state;
  if (initialState === "running") {
    return true;
  }
  try {
    await ctx.resume();
  } catch {
    return false;
  }
  const resumedState: AudioContextState = ctx.state;
  return resumedState === "running";
}

function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (sharedNoiseBuffer && sharedNoiseBuffer.sampleRate === ctx.sampleRate) {
    return sharedNoiseBuffer;
  }

  const length = Math.floor(ctx.sampleRate * 2);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const channelData = buffer.getChannelData(0);

  for (let i = 0; i < length; i += 1) {
    channelData[i] = Math.random() * 2 - 1;
  }

  sharedNoiseBuffer = buffer;
  return buffer;
}

function createNoiseSource(ctx: AudioContext): AudioBufferSourceNode {
  const source = ctx.createBufferSource();
  source.buffer = getNoiseBuffer(ctx);
  source.loop = true;
  return source;
}

function rampGain(gainNode: GainNode, value: number, fadeSeconds: number) {
  const now = gainNode.context.currentTime;
  gainNode.gain.cancelScheduledValues(now);
  gainNode.gain.setValueAtTime(gainNode.gain.value, now);
  gainNode.gain.linearRampToValueAtTime(value, now + fadeSeconds);
}

function createRandomScheduler(
  minMs: number,
  maxMs: number,
  callback: () => void
): () => void {
  let timer: number | null = null;
  let active = true;

  const run = () => {
    if (!active) return;
    callback();
    timer = window.setTimeout(run, randomBetween(minMs, maxMs));
  };

  timer = window.setTimeout(run, randomBetween(minMs, maxMs));

  return () => {
    active = false;
    if (timer !== null) {
      window.clearTimeout(timer);
    }
  };
}

function stopAndDisconnect(nodes: StoppableNode[]) {
  const now = nodes[0]?.context.currentTime ?? 0;
  nodes.forEach((node) => {
    try {
      node.stop?.(now + 0.05);
    } catch {
      // noop
    }
    try {
      node.disconnect();
    } catch {
      // noop
    }
  });
}

function createClearMode(ctx: AudioContext, master: GainNode, period: WeatherPeriod): () => void {
  const isNight = period === "night";
  const nodes: StoppableNode[] = [];
  const cancels: Array<() => void> = [];

  const windNoise = createNoiseSource(ctx);
  const windHighPass = ctx.createBiquadFilter();
  windHighPass.type = "highpass";
  windHighPass.frequency.value = 780;
  const windLowPass = ctx.createBiquadFilter();
  windLowPass.type = "lowpass";
  windLowPass.frequency.value = 2500;
  const windGain = ctx.createGain();
  windGain.gain.value = isNight ? 0.0085 : 0.0058;

  windNoise.connect(windHighPass);
  windHighPass.connect(windLowPass);
  windLowPass.connect(windGain);
  windGain.connect(master);
  windNoise.start();

  const tone = ctx.createOscillator();
  tone.type = "sine";
  tone.frequency.value = isNight ? 330 : 432;
  const toneGain = ctx.createGain();
  toneGain.gain.value = isNight ? 0.0014 : 0.0024;
  tone.connect(toneGain);
  toneGain.connect(master);
  tone.start();

  const lfo = ctx.createOscillator();
  lfo.type = "sine";
  lfo.frequency.value = isNight ? 0.08 : 0.16;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = isNight ? 16 : 26;
  lfo.connect(lfoGain);
  lfoGain.connect(tone.frequency);
  lfo.start();

  if (isNight) {
    const cricketCancel = createRandomScheduler(2300, 4600, () => {
      const now = ctx.currentTime;
      const step = randomBetween(0.046, 0.058);
      const pulses = Math.floor(randomBetween(7, 13));
      const chirper = ctx.createOscillator();
      chirper.type = "square";
      chirper.frequency.setValueAtTime(randomBetween(2700, 3600), now);
      chirper.frequency.exponentialRampToValueAtTime(randomBetween(2200, 2900), now + 0.8);

      const chirperGain = ctx.createGain();
      chirperGain.gain.setValueAtTime(0.0001, now);
      for (let i = 0; i < pulses; i += 1) {
        const pulseStart = now + i * step;
        chirperGain.gain.setValueAtTime(0.0001, pulseStart);
        chirperGain.gain.linearRampToValueAtTime(randomBetween(0.0038, 0.0056), pulseStart + 0.006);
        chirperGain.gain.exponentialRampToValueAtTime(0.0001, pulseStart + step * 0.82);
      }

      chirper.connect(chirperGain);
      chirperGain.connect(master);
      chirper.start();
      chirper.stop(now + pulses * step + 0.1);
    });

    const distantCricketCancel = createRandomScheduler(5200, 9800, () => {
      const now = ctx.currentTime + randomBetween(0.02, 0.18);
      const pulses = Math.floor(randomBetween(4, 8));
      const step = randomBetween(0.052, 0.068);
      const distant = ctx.createOscillator();
      distant.type = "triangle";
      distant.frequency.setValueAtTime(randomBetween(2100, 2900), now);
      distant.frequency.exponentialRampToValueAtTime(randomBetween(1700, 2400), now + 0.54);

      const distantGain = ctx.createGain();
      distantGain.gain.setValueAtTime(0.0001, now);
      for (let i = 0; i < pulses; i += 1) {
        const pulseStart = now + i * step;
        distantGain.gain.setValueAtTime(0.0001, pulseStart);
        distantGain.gain.linearRampToValueAtTime(randomBetween(0.0018, 0.0032), pulseStart + 0.007);
        distantGain.gain.exponentialRampToValueAtTime(0.0001, pulseStart + step * 0.84);
      }

      distant.connect(distantGain);
      distantGain.connect(master);
      distant.start(now);
      distant.stop(now + pulses * step + 0.08);
    });

    cancels.push(cricketCancel, distantCricketCancel);
  } else {
    const birdCallCancel = createRandomScheduler(2200, 5200, () => {
      const phraseStart = ctx.currentTime;
      const chirpCount = Math.floor(randomBetween(2, 5));

      for (let i = 0; i < chirpCount; i += 1) {
        const chirp = ctx.createOscillator();
        chirp.type = i % 2 === 0 ? "sine" : "triangle";

        const start = phraseStart + i * randomBetween(0.09, 0.17);
        const peak = randomBetween(1400, 2200);
        const end = randomBetween(860, 1280);

        chirp.frequency.setValueAtTime(peak * 0.86, start);
        chirp.frequency.exponentialRampToValueAtTime(peak, start + 0.03);
        chirp.frequency.exponentialRampToValueAtTime(end, start + 0.14);

        const chirpGain = ctx.createGain();
        chirpGain.gain.setValueAtTime(0.0001, start);
        chirpGain.gain.linearRampToValueAtTime(randomBetween(0.0048, 0.0064), start + 0.015);
        chirpGain.gain.exponentialRampToValueAtTime(0.0001, start + 0.15);

        chirp.connect(chirpGain);
        chirpGain.connect(master);
        chirp.start(start);
        chirp.stop(start + 0.2);
      }
    });

    const distantBirdCancel = createRandomScheduler(9000, 15000, () => {
      const now = ctx.currentTime;
      const chirp = ctx.createOscillator();
      chirp.type = "triangle";
      chirp.frequency.setValueAtTime(randomBetween(940, 1280), now);
      chirp.frequency.exponentialRampToValueAtTime(randomBetween(620, 820), now + 0.34);
      const chirpGain = ctx.createGain();
      chirpGain.gain.setValueAtTime(0.0001, now);
      chirpGain.gain.linearRampToValueAtTime(0.0032, now + 0.05);
      chirpGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.4);
      chirp.connect(chirpGain);
      chirpGain.connect(master);
      chirp.start();
      chirp.stop(now + 0.45);
    });

    cancels.push(birdCallCancel, distantBirdCancel);
  }

  nodes.push(
    windNoise,
    windHighPass,
    windLowPass,
    windGain,
    tone,
    toneGain,
    lfo,
    lfoGain
  );

  return () => {
    cancels.forEach((cancel) => cancel());
    stopAndDisconnect(nodes);
  };
}

function createStormMode(ctx: AudioContext, master: GainNode, period: WeatherPeriod): () => void {
  const isNight = period === "night";
  const nodes: StoppableNode[] = [];
  const cancels: Array<() => void> = [];

  const rainNoise = createNoiseSource(ctx);
  const rainBand = ctx.createBiquadFilter();
  rainBand.type = "bandpass";
  rainBand.frequency.value = 1900;
  rainBand.Q.value = 0.18;
  const rainGain = ctx.createGain();
  rainGain.gain.value = isNight ? 0.025 : 0.018;
  rainNoise.connect(rainBand);
  rainBand.connect(rainGain);
  rainGain.connect(master);
  rainNoise.start();

  const rumble = ctx.createOscillator();
  rumble.type = "triangle";
  rumble.frequency.value = isNight ? 48 : 60;
  const rumbleGain = ctx.createGain();
  rumbleGain.gain.value = isNight ? 0.0076 : 0.0052;
  rumble.connect(rumbleGain);
  rumbleGain.connect(master);
  rumble.start();

  const rumbleLfo = ctx.createOscillator();
  rumbleLfo.type = "sine";
  rumbleLfo.frequency.value = 0.09;
  const rumbleLfoGain = ctx.createGain();
  rumbleLfoGain.gain.value = 8;
  rumbleLfo.connect(rumbleLfoGain);
  rumbleLfoGain.connect(rumble.frequency);
  rumbleLfo.start();

  const safeDisconnect = (node: AudioNode | null) => {
    if (!node) return;
    try {
      node.disconnect();
    } catch {
      // noop
    }
  };

  const attachEndedCleanup = (source: AudioScheduledSourceNode, chain: AudioNode[]) => {
    source.onended = () => {
      chain.forEach((node) => safeDisconnect(node));
    };
  };

  const connectWithPan = (input: AudioNode, panValue: number): StereoPannerNode | null => {
    if (typeof ctx.createStereoPanner !== "function") {
      input.connect(master);
      return null;
    }
    const panner = ctx.createStereoPanner();
    panner.pan.value = panValue;
    input.connect(panner);
    panner.connect(master);
    return panner;
  };

  const playThunderStrike = (startAt: number, profile: "near" | "distant") => {
    const isNear = profile === "near";
    const intensity = isNear ? randomBetween(0.9, 1.2) : randomBetween(0.56, 0.82);
    const basePan = randomBetween(-0.85, 0.85);

    const crackNoise = createNoiseSource(ctx);
    const crackHighPass = ctx.createBiquadFilter();
    crackHighPass.type = "highpass";
    crackHighPass.frequency.value = isNear ? randomBetween(1700, 2200) : randomBetween(1200, 1700);
    const crackBandPass = ctx.createBiquadFilter();
    crackBandPass.type = "bandpass";
    crackBandPass.frequency.value = isNear ? randomBetween(2200, 3200) : randomBetween(1600, 2400);
    crackBandPass.Q.value = 0.7;
    const crackGain = ctx.createGain();
    crackGain.gain.setValueAtTime(0.0001, startAt);
    crackGain.gain.linearRampToValueAtTime((isNear ? 0.04 : 0.016) * intensity, startAt + 0.008);
    crackGain.gain.exponentialRampToValueAtTime(0.0001, startAt + (isNear ? 0.16 : 0.24));
    crackNoise.connect(crackHighPass);
    crackHighPass.connect(crackBandPass);
    crackBandPass.connect(crackGain);
    const crackPanner = connectWithPan(crackGain, basePan);
    crackNoise.start(startAt);
    crackNoise.stop(startAt + (isNear ? 0.22 : 0.3));
    attachEndedCleanup(
      crackNoise,
      [crackNoise, crackHighPass, crackBandPass, crackGain, crackPanner].filter(Boolean) as AudioNode[]
    );

    const snap = ctx.createOscillator();
    snap.type = "triangle";
    snap.frequency.setValueAtTime(randomBetween(700, 1000), startAt);
    snap.frequency.exponentialRampToValueAtTime(randomBetween(210, 320), startAt + 0.09);
    const snapGain = ctx.createGain();
    snapGain.gain.setValueAtTime(0.0001, startAt);
    snapGain.gain.linearRampToValueAtTime((isNear ? 0.02 : 0.008) * intensity, startAt + 0.01);
    snapGain.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.12);
    snap.connect(snapGain);
    const snapPanner = connectWithPan(snapGain, basePan * 0.9);
    snap.start(startAt);
    snap.stop(startAt + 0.16);
    attachEndedCleanup(snap, [snap, snapGain, snapPanner].filter(Boolean) as AudioNode[]);

    const bodyStart = startAt + (isNear ? 0.02 : 0.08);
    const bodyNoise = createNoiseSource(ctx);
    const bodyBandPass = ctx.createBiquadFilter();
    bodyBandPass.type = "bandpass";
    bodyBandPass.frequency.setValueAtTime(isNear ? randomBetween(180, 280) : randomBetween(120, 190), bodyStart);
    bodyBandPass.frequency.exponentialRampToValueAtTime(
      isNear ? randomBetween(70, 120) : randomBetween(50, 88),
      bodyStart + (isNear ? 1.5 : 2.2)
    );
    bodyBandPass.Q.value = 0.45;
    const bodyLowPass = ctx.createBiquadFilter();
    bodyLowPass.type = "lowpass";
    bodyLowPass.frequency.setValueAtTime(isNear ? 1400 : 980, bodyStart);
    bodyLowPass.frequency.exponentialRampToValueAtTime(isNear ? 340 : 260, bodyStart + (isNear ? 2.2 : 3));
    const bodyGain = ctx.createGain();
    bodyGain.gain.setValueAtTime(0.0001, bodyStart);
    bodyGain.gain.linearRampToValueAtTime((isNear ? 0.056 : 0.036) * intensity, bodyStart + 0.07);
    bodyGain.gain.exponentialRampToValueAtTime(0.0001, bodyStart + (isNear ? 2.6 : 3.4));
    bodyNoise.connect(bodyBandPass);
    bodyBandPass.connect(bodyLowPass);
    bodyLowPass.connect(bodyGain);
    const bodyPanner = connectWithPan(bodyGain, basePan * 0.62);
    bodyNoise.start(bodyStart);
    bodyNoise.stop(bodyStart + (isNear ? 2.9 : 3.8));
    attachEndedCleanup(
      bodyNoise,
      [bodyNoise, bodyBandPass, bodyLowPass, bodyGain, bodyPanner].filter(Boolean) as AudioNode[]
    );

    const tailStart = bodyStart + (isNear ? 0.2 : 0.35);
    const tailNoise = createNoiseSource(ctx);
    const tailLowPass = ctx.createBiquadFilter();
    tailLowPass.type = "lowpass";
    tailLowPass.frequency.value = isNear ? 460 : 360;
    const tailGain = ctx.createGain();
    tailGain.gain.setValueAtTime(0.0001, tailStart);
    tailGain.gain.linearRampToValueAtTime((isNear ? 0.03 : 0.022) * intensity, tailStart + 0.16);
    tailGain.gain.exponentialRampToValueAtTime(0.0001, tailStart + (isNear ? 4.2 : 5.1));
    tailNoise.connect(tailLowPass);
    tailLowPass.connect(tailGain);
    const tailPanner = connectWithPan(tailGain, -basePan * 0.5);
    tailNoise.start(tailStart);
    tailNoise.stop(tailStart + (isNear ? 4.5 : 5.4));
    attachEndedCleanup(
      tailNoise,
      [tailNoise, tailLowPass, tailGain, tailPanner].filter(Boolean) as AudioNode[]
    );

    const subStart = bodyStart + 0.02;
    const sub = ctx.createOscillator();
    sub.type = "sine";
    sub.frequency.setValueAtTime(isNear ? randomBetween(76, 94) : randomBetween(58, 74), subStart);
    sub.frequency.exponentialRampToValueAtTime(
      isNear ? randomBetween(30, 40) : randomBetween(24, 34),
      subStart + (isNear ? 2.3 : 3.1)
    );
    const subGain = ctx.createGain();
    subGain.gain.setValueAtTime(0.0001, subStart);
    subGain.gain.linearRampToValueAtTime((isNear ? 0.032 : 0.022) * intensity, subStart + 0.08);
    subGain.gain.exponentialRampToValueAtTime(0.0001, subStart + (isNear ? 2.7 : 3.5));
    sub.connect(subGain);
    const subPanner = connectWithPan(subGain, basePan * 0.35);
    sub.start(subStart);
    sub.stop(subStart + (isNear ? 2.9 : 3.7));
    attachEndedCleanup(sub, [sub, subGain, subPanner].filter(Boolean) as AudioNode[]);
  };

  const thunderCancel = createRandomScheduler(isNight ? 4600 : 5600, isNight ? 9000 : 12000, () => {
    const baseTime = ctx.currentTime + randomBetween(0.03, 0.16);
    const profile: "near" | "distant" = Math.random() < (isNight ? 0.58 : 0.5) ? "near" : "distant";
    playThunderStrike(baseTime, profile);
    if (Math.random() < 0.36) {
      playThunderStrike(baseTime + randomBetween(0.24, 0.78), "distant");
    }
  });

  const distantThunderCancel = createRandomScheduler(isNight ? 9200 : 12000, isNight ? 17000 : 22000, () => {
    playThunderStrike(ctx.currentTime + randomBetween(0.08, 0.24), "distant");
  });

  nodes.push(
    rainNoise,
    rainBand,
    rainGain,
    rumble,
    rumbleGain,
    rumbleLfo,
    rumbleLfoGain
  );
  cancels.push(thunderCancel, distantThunderCancel);

  return () => {
    cancels.forEach((cancel) => cancel());
    stopAndDisconnect(nodes);
  };
}

function createSnowMode(ctx: AudioContext, master: GainNode, period: WeatherPeriod): () => void {
  const isNight = period === "night";
  const nodes: StoppableNode[] = [];
  const cancels: Array<() => void> = [];

  const snowNoise = createNoiseSource(ctx);
  const snowHighPass = ctx.createBiquadFilter();
  snowHighPass.type = "highpass";
  snowHighPass.frequency.value = 1500;
  const snowLowPass = ctx.createBiquadFilter();
  snowLowPass.type = "lowpass";
  snowLowPass.frequency.value = 5200;
  const snowGain = ctx.createGain();
  snowGain.gain.value = isNight ? 0.0048 : 0.0063;

  snowNoise.connect(snowHighPass);
  snowHighPass.connect(snowLowPass);
  snowLowPass.connect(snowGain);
  snowGain.connect(master);
  snowNoise.start();

  const pad = ctx.createOscillator();
  pad.type = "sine";
  pad.frequency.value = isNight ? 220 : 280;
  const padGain = ctx.createGain();
  padGain.gain.value = isNight ? 0.0013 : 0.0018;
  pad.connect(padGain);
  padGain.connect(master);
  pad.start();

  const shimmerCancel = createRandomScheduler(isNight ? 14000 : 9000, isNight ? 22000 : 15000, () => {
    const shimmer = ctx.createOscillator();
    shimmer.type = "sine";
    shimmer.frequency.setValueAtTime(randomBetween(430, 620), ctx.currentTime);
    shimmer.frequency.exponentialRampToValueAtTime(randomBetween(240, 360), ctx.currentTime + 0.7);
    const shimmerGain = ctx.createGain();
    shimmerGain.gain.setValueAtTime(0, ctx.currentTime);
    shimmerGain.gain.linearRampToValueAtTime(isNight ? 0.0018 : 0.0032, ctx.currentTime + 0.2);
    shimmerGain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.85);
    shimmer.connect(shimmerGain);
    shimmerGain.connect(master);
    shimmer.start();
    shimmer.stop(ctx.currentTime + 0.95);
  });

  nodes.push(snowNoise, snowHighPass, snowLowPass, snowGain, pad, padGain);
  cancels.push(shimmerCancel);

  return () => {
    cancels.forEach((cancel) => cancel());
    stopAndDisconnect(nodes);
  };
}

function createAutumnMode(ctx: AudioContext, master: GainNode, period: WeatherPeriod): () => void {
  const isNight = period === "night";
  const nodes: StoppableNode[] = [];
  const cancels: Array<() => void> = [];

  const rustleNoise = createNoiseSource(ctx);
  const rustleBand = ctx.createBiquadFilter();
  rustleBand.type = "bandpass";
  rustleBand.frequency.value = 780;
  rustleBand.Q.value = 0.4;
  const rustleGain = ctx.createGain();
  rustleGain.gain.value = isNight ? 0.0063 : 0.0092;
  rustleNoise.connect(rustleBand);
  rustleBand.connect(rustleGain);
  rustleGain.connect(master);
  rustleNoise.start();

  const breeze = ctx.createOscillator();
  breeze.type = "triangle";
  breeze.frequency.value = isNight ? 145 : 182;
  const breezeGain = ctx.createGain();
  breezeGain.gain.value = isNight ? 0.0014 : 0.0022;
  breeze.connect(breezeGain);
  breezeGain.connect(master);
  breeze.start();

  const rustleBurstCancel = createRandomScheduler(isNight ? 4200 : 2600, isNight ? 7600 : 4800, () => {
    const burst = createNoiseSource(ctx);
    const burstFilter = ctx.createBiquadFilter();
    burstFilter.type = "highpass";
    burstFilter.frequency.value = randomBetween(900, 1300);
    const burstGain = ctx.createGain();
    burstGain.gain.setValueAtTime(0, ctx.currentTime);
    burstGain.gain.linearRampToValueAtTime(isNight ? 0.0068 : 0.0105, ctx.currentTime + 0.06);
    burstGain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.38);
    burst.connect(burstFilter);
    burstFilter.connect(burstGain);
    burstGain.connect(master);
    burst.start();
    burst.stop(ctx.currentTime + 0.45);
  });

  const windWhooshCancel = createRandomScheduler(isNight ? 6200 : 4600, isNight ? 10800 : 8600, () => {
    const start = ctx.currentTime + randomBetween(0.03, 0.16);
    const duration = randomBetween(isNight ? 2.6 : 2.1, isNight ? 3.6 : 3.1);
    const panStart = randomBetween(-0.85, 0.85);
    const panEnd = -panStart * randomBetween(0.45, 0.78);

    const whoosh = createNoiseSource(ctx);
    const whooshHighPass = ctx.createBiquadFilter();
    whooshHighPass.type = "highpass";
    whooshHighPass.frequency.setValueAtTime(randomBetween(180, 260), start);
    whooshHighPass.frequency.exponentialRampToValueAtTime(randomBetween(520, 760), start + duration * 0.55);
    whooshHighPass.frequency.exponentialRampToValueAtTime(randomBetween(220, 340), start + duration);

    const whooshBand = ctx.createBiquadFilter();
    whooshBand.type = "bandpass";
    whooshBand.frequency.setValueAtTime(randomBetween(380, 560), start);
    whooshBand.frequency.exponentialRampToValueAtTime(randomBetween(900, 1320), start + duration * 0.45);
    whooshBand.frequency.exponentialRampToValueAtTime(randomBetween(460, 720), start + duration);
    whooshBand.Q.value = 0.55;

    const whooshGain = ctx.createGain();
    whooshGain.gain.setValueAtTime(0.0001, start);
    whooshGain.gain.linearRampToValueAtTime(isNight ? 0.012 : 0.016, start + duration * 0.24);
    whooshGain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    let whooshPanner: StereoPannerNode | null = null;

    whoosh.connect(whooshHighPass);
    whooshHighPass.connect(whooshBand);
    whooshBand.connect(whooshGain);
    if (typeof ctx.createStereoPanner === "function") {
      whooshPanner = ctx.createStereoPanner();
      whooshPanner.pan.setValueAtTime(panStart, start);
      whooshPanner.pan.linearRampToValueAtTime(panEnd, start + duration);
      whooshGain.connect(whooshPanner);
      whooshPanner.connect(master);
    } else {
      whooshGain.connect(master);
    }

    whoosh.onended = () => {
      try {
        whoosh.disconnect();
      } catch {
        // noop
      }
      try {
        whooshHighPass.disconnect();
      } catch {
        // noop
      }
      try {
        whooshBand.disconnect();
      } catch {
        // noop
      }
      try {
        whooshGain.disconnect();
      } catch {
        // noop
      }
      try {
        whooshPanner?.disconnect();
      } catch {
        // noop
      }
    };

    whoosh.start(start);
    whoosh.stop(start + duration + 0.08);
  });

  nodes.push(rustleNoise, rustleBand, rustleGain, breeze, breezeGain);
  cancels.push(rustleBurstCancel, windWhooshCancel);

  return () => {
    cancels.forEach((cancel) => cancel());
    stopAndDisconnect(nodes);
  };
}

function createModeAudio(
  weatherMode: WeatherMode,
  period: WeatherPeriod,
  ctx: AudioContext,
  master: GainNode
): () => void {
  switch (weatherMode) {
    case "none":
      return () => {};
    case "storm":
      return createStormMode(ctx, master, period);
    case "snow":
      return createSnowMode(ctx, master, period);
    case "autumn":
      return createAutumnMode(ctx, master, period);
    case "clear":
    default:
      return createClearMode(ctx, master, period);
  }
}

export default function WeatherSoundEngine() {
  const { enabled } = useSoundEffects();
  const { theme } = useTheme();
  const { weatherMode } = useWeatherMode();
  const weatherPeriod: WeatherPeriod = theme === "dark" ? "night" : "day";
  const audioContextRef = useRef<AudioContext | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const cleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    return () => {
      cleanupRef.current?.();
      cleanupRef.current = null;
      masterGainRef.current?.disconnect();
      masterGainRef.current = null;
      if (audioContextRef.current) {
        void audioContextRef.current.close();
      }
      audioContextRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!enabled || weatherMode === "none") {
      return;
    }

    const unlockAudio = () => {
      const ctx = audioContextRef.current;
      if (!ctx) {
        return;
      }
      void ensureContextRunning(ctx);
    };

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        unlockAudio();
      }
    };

    unlockAudio();
    window.addEventListener("pointerdown", unlockAudio, true);
    window.addEventListener("touchstart", unlockAudio, true);
    window.addEventListener("keydown", unlockAudio, true);
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      window.removeEventListener("pointerdown", unlockAudio, true);
      window.removeEventListener("touchstart", unlockAudio, true);
      window.removeEventListener("keydown", unlockAudio, true);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [enabled, weatherMode]);

  useEffect(() => {
    const ctor = getAudioCtor();
    if (!ctor) {
      return;
    }

    if (!audioContextRef.current) {
      const ctx = new ctor();
      const master = ctx.createGain();
      master.gain.value = 0;
      master.connect(ctx.destination);
      audioContextRef.current = ctx;
      masterGainRef.current = master;
    }

    const ctx = audioContextRef.current;
    const master = masterGainRef.current;
    if (!ctx || !master) {
      return;
    }

    cleanupRef.current?.();
    cleanupRef.current = null;

    if (!enabled || weatherMode === "none") {
      rampGain(master, 0, 0.32);
      return;
    }

    void ensureContextRunning(ctx);
    cleanupRef.current = createModeAudio(weatherMode, weatherPeriod, ctx, master);
    rampGain(master, MASTER_ACTIVE_GAIN, 0.45);

    return () => {
      cleanupRef.current?.();
      cleanupRef.current = null;
    };
  }, [enabled, weatherMode, weatherPeriod]);

  return null;
}
