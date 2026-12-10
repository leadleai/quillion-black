"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * The hum. On by default, on every page, synthesised live with the Web
 * Audio API (no audio file).
 *
 * Browsers do not let any page make sound until the visitor first touches,
 * clicks or presses a key, so it wakes on that first interaction, anywhere.
 * It lives in the root layout, so it keeps playing across page changes.
 *
 * Phone speakers cannot reproduce the low drone, so quieter harmonics sit
 * above it to carry the hum on small speakers. A small mute control stays,
 * because sound that starts by itself must be stoppable (WCAG 1.4.2); a
 * visitor who mutes stays muted.
 */
const LEVEL = 0.11;
const MUTE_KEY = "qb_muted";

type Rig = { ctx: AudioContext; master: GainNode };

function build(): Rig {
  const nav = navigator as Navigator & { audioSession?: { type: string } };
  // iOS: play through the silent switch, like music rather than a ringtone.
  if (nav.audioSession) nav.audioSession.type = "playback";

  const ctx = new AudioContext();
  const master = ctx.createGain();
  master.gain.value = 0;
  master.connect(ctx.destination);

  const tone = ctx.createBiquadFilter();
  tone.type = "lowpass";
  tone.frequency.value = 900;
  tone.Q.value = 0.4;
  tone.connect(master);

  // The drone (felt on headphones and laptops) and the harmonics (heard on phones).
  const voices: Array<[number, number]> = [
    [55, 0.42], [55.3, 0.38],      // the beating root
    [110.2, 0.2], [164.8, 0.12],   // octave and fifth
    [220.4, 0.08], [329.6, 0.035], // what a phone speaker can actually play
  ];
  for (const [freq, level] of voices) {
    const osc = ctx.createOscillator();
    osc.type = freq > 200 ? "triangle" : "sine";
    osc.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.value = level;
    osc.connect(g).connect(tone);
    osc.start();
  }

  // Breath of filtered noise: wind under a door.
  const noise = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = noise;
  src.loop = true;
  const band = ctx.createBiquadFilter();
  band.type = "bandpass";
  band.frequency.value = 320;
  band.Q.value = 0.8;
  const ng = ctx.createGain();
  ng.gain.value = 0.04;
  src.connect(band).connect(ng).connect(tone);
  src.start();

  // A slow swell, one breath every ~19 s.
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.053;
  const depth = ctx.createGain();
  depth.gain.value = 260;
  lfo.connect(depth).connect(tone.frequency);
  lfo.start();

  return { ctx, master };
}

function fade(rig: Rig, to: number, seconds: number) {
  const t = rig.ctx.currentTime;
  rig.master.gain.cancelScheduledValues(t);
  rig.master.gain.setValueAtTime(rig.master.gain.value, t);
  rig.master.gain.linearRampToValueAtTime(to, t + seconds);
}

export function AmbientSound() {
  const rig = useRef<Rig | null>(null);
  const mutedRef = useRef(false);
  const [muted, setMuted] = useState(false);
  const [playing, setPlaying] = useState(false);

  const wake = useCallback(() => {
    if (mutedRef.current) return;
    try {
      rig.current ??= build();
      const r = rig.current;
      void r.ctx.resume().then(() => {
        if (r.ctx.state === "running" && !mutedRef.current) {
          fade(r, LEVEL, 3);
          setPlaying(true);
        }
      });
    } catch {
      /* no Web Audio: stay silent */
    }
  }, []);

  useEffect(() => {
    const stored = window.localStorage.getItem(MUTE_KEY) === "1";
    mutedRef.current = stored;
    if (stored) queueMicrotask(() => setMuted(true));

    // The first interaction of any kind wakes it. touchend and click are the
    // gestures iOS accepts for starting audio.
    const events = ["pointerdown", "touchend", "click", "keydown"] as const;
    const onGesture = () => {
      wake();
      if (rig.current?.ctx.state === "running" || mutedRef.current) {
        events.forEach((e) => window.removeEventListener(e, onGesture, true));
      }
    };
    events.forEach((e) => window.addEventListener(e, onGesture, true));

    // Quiet while the tab is hidden; back when it returns.
    const onVisibility = () => {
      const r = rig.current;
      if (!r) return;
      if (document.hidden) void r.ctx.suspend();
      else if (!mutedRef.current) void r.ctx.resume();
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      events.forEach((e) => window.removeEventListener(e, onGesture, true));
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [wake]);

  const toggle = () => {
    const next = !mutedRef.current;
    mutedRef.current = next;
    setMuted(next);
    window.localStorage.setItem(MUTE_KEY, next ? "1" : "0");
    const r = rig.current;
    if (next) {
      if (r) {
        fade(r, 0, 0.8);
        window.setTimeout(() => mutedRef.current && void r.ctx.suspend(), 900);
      }
      setPlaying(false);
    } else {
      wake();
    }
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={!muted}
      aria-label={muted ? "Unmute the ambient hum" : "Mute the ambient hum"}
      className="group flex cursor-pointer items-center gap-2 p-2 font-mono text-[10px] uppercase tracking-[0.3em] text-ash transition-colors duration-700 hover:text-bone"
    >
      <span
        aria-hidden="true"
        className={`inline-block h-1.5 w-1.5 rounded-full ${muted ? "bg-ash/40" : playing ? "hum-dot bg-blood" : "bg-blood/40"}`}
      />
      {muted ? "sound · off" : "sound · on"}
    </button>
  );
}
