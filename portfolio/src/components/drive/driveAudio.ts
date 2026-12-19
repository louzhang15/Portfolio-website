/**
 * Zero-asset procedural Web Audio synthesizer for /game (100% CSP-safe, no external files).
 * Lazily boots ONLY when the player unmutes audio, and auto-suspends when muted or hidden.
 */
import { car, driveFxBus, driveStore, type DriveFxEvent } from "./driveStore";

let ctx: AudioContext | null = null;
let engineOsc: OscillatorNode | null = null;
let engineGain: GainNode | null = null;
let turboOsc: OscillatorNode | null = null;
let turboGain: GainNode | null = null;
let driftGain: GainNode | null = null;
let driftFilter: BiquadFilterNode | null = null;
let noiseBuffer: AudioBuffer | null = null;
let unsubFx: (() => void) | null = null;

function createNoiseBuffer(audio: AudioContext) {
  const len = audio.sampleRate;
  const buf = audio.createBuffer(1, len, audio.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  return buf;
}

function ensureContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (ctx) return ctx;
  const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  try {
    ctx = new AC();
    noiseBuffer = createNoiseBuffer(ctx);

    // Soft toy-car engine hum (low-pass filtered triangle wave)
    const engFilter = ctx.createBiquadFilter();
    engFilter.type = "lowpass";
    engFilter.frequency.value = 260;
    engFilter.connect(ctx.destination);

    engineGain = ctx.createGain();
    engineGain.gain.value = 0;
    engineGain.connect(engFilter);

    engineOsc = ctx.createOscillator();
    engineOsc.type = "triangle";
    engineOsc.frequency.value = 58;
    engineOsc.connect(engineGain);
    engineOsc.start();

    // Subtle boost whine layer
    turboGain = ctx.createGain();
    turboGain.gain.value = 0;
    turboGain.connect(ctx.destination);

    turboOsc = ctx.createOscillator();
    turboOsc.type = "sine";
    turboOsc.frequency.value = 180;
    turboOsc.connect(turboGain);
    turboOsc.start();

    // Filtered noise for tire drift chirp
    driftFilter = ctx.createBiquadFilter();
    driftFilter.type = "bandpass";
    driftFilter.frequency.value = 1150;
    driftFilter.Q.value = 2.6;

    driftGain = ctx.createGain();
    driftGain.gain.value = 0;
    driftFilter.connect(driftGain);
    driftGain.connect(ctx.destination);

    const driftSrc = ctx.createBufferSource();
    driftSrc.buffer = noiseBuffer;
    driftSrc.loop = true;
    driftSrc.connect(driftFilter);
    driftSrc.start();

    if (!unsubFx) {
      unsubFx = driveFxBus.subscribe(playFx);
    }
    return ctx;
  } catch {
    return null;
  }
}

function playTone(audio: AudioContext, freq: number, start: number, dur: number, gainPeak: number, type: OscillatorType = "triangle") {
  const osc = audio.createOscillator();
  const g = audio.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  g.gain.setValueAtTime(0.0001, start);
  g.gain.exponentialRampToValueAtTime(gainPeak, start + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  osc.connect(g);
  g.connect(audio.destination);
  osc.start(start);
  osc.stop(start + dur + 0.02);
}

function playFx(event: DriveFxEvent, payload = 1) {
  if (!driveStore.getSoundOn() || document.hidden) return;
  const audio = ensureContext();
  if (!audio || audio.state !== "running") return;
  const t = audio.currentTime;

  if (event === "discover") {
    // Ascending major triad chime (C5 - E5 - G5)
    playTone(audio, 523.25, t, 0.22, 0.045, "sine");
    playTone(audio, 659.25, t + 0.07, 0.24, 0.04, "sine");
    playTone(audio, 783.99, t + 0.14, 0.36, 0.045, "triangle");
    return;
  }
  if (event === "strike") {
    // Cheerful bowling fanfare
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      playTone(audio, f, t + i * 0.065, 0.28, 0.042, "triangle");
    });
    return;
  }
  if (event === "ramp") {
    // Rising air whoosh
    const osc = audio.createOscillator();
    const g = audio.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(220, t);
    osc.frequency.exponentialRampToValueAtTime(620, t + 0.22);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.038, t + 0.04);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
    osc.connect(g);
    g.connect(audio.destination);
    osc.start(t);
    osc.stop(t + 0.3);
    return;
  }
  if (event === "horn") {
    // Friendly dual-tone car horn (440 Hz + 554 Hz)
    playTone(audio, 440, t, 0.16, 0.036, "triangle");
    playTone(audio, 554.37, t, 0.16, 0.028, "triangle");
    return;
  }
  if (event === "impact") {
    const strength = Math.max(0.15, Math.min(1, payload));
    const osc = audio.createOscillator();
    const g = audio.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(125 + strength * 40, t);
    osc.frequency.exponentialRampToValueAtTime(48, t + 0.11);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.045 * strength, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.13);
    osc.connect(g);
    g.connect(audio.destination);
    osc.start(t);
    osc.stop(t + 0.15);
  }
}

export function syncDriveAudioState() {
  const on = driveStore.getSoundOn() && !document.hidden;
  if (on) {
    const audio = ensureContext();
    if (audio && audio.state === "suspended") {
      audio.resume().catch(() => undefined);
    }
  } else if (ctx && ctx.state === "running") {
    ctx.suspend().catch(() => undefined);
  }
}

export function stepDriveAudio(paused: boolean) {
  if (!ctx || !engineOsc || !engineGain || !turboOsc || !turboGain || !driftGain) return;
  const active = driveStore.getSoundOn() && !paused && !document.hidden && ctx.state === "running";
  const now = ctx.currentTime;
  if (!active) {
    engineGain.gain.setTargetAtTime(0, now, 0.08);
    turboGain.gain.setTargetAtTime(0, now, 0.08);
    driftGain.gain.setTargetAtTime(0, now, 0.05);
    return;
  }
  const absSpeed = Math.abs(car.speed);
  const speedRatio = Math.min(1.4, absSpeed / 20);
  engineOsc.frequency.setTargetAtTime(55 + speedRatio * 78, now, 0.06);
  engineGain.gain.setTargetAtTime(0.008 + Math.min(0.026, speedRatio * 0.022), now, 0.08);

  turboOsc.frequency.setTargetAtTime(190 + speedRatio * 140, now, 0.06);
  turboGain.gain.setTargetAtTime(car.boosting ? 0.014 : 0, now, 0.06);

  const driftLevel = car.drifting && !car.airborne && absSpeed > 3.5 ? 0.022 : 0;
  driftGain.gain.setTargetAtTime(driftLevel, now, 0.04);
}

export function disposeDriveAudio() {
  if (unsubFx) {
    unsubFx();
    unsubFx = null;
  }
  if (ctx) {
    ctx.close().catch(() => undefined);
    ctx = null;
  }
  engineOsc = null;
  engineGain = null;
  turboOsc = null;
  turboGain = null;
  driftGain = null;
  driftFilter = null;
  noiseBuffer = null;
}
