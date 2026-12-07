"use client";

import { useRef, useState } from "react";

/**
 * Ambient drone, synthesised live with the Web Audio API — no audio file.
 * Two detuned low sines beating slowly, a breath of filtered noise,
 * and a very slow swell. Off by default; nothing plays until clicked.
 */
export function SoundToggle() {
  const [on, setOn] = useState(false);
  const ctxRef = useRef<AudioContext | null>(null);
  const masterRef = useRef<GainNode | null>(null);

  const start = () => {
    const ctx = new AudioContext();
    const master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);

    const low = ctx.createBiquadFilter();
    low.type = "lowpass";
    low.frequency.value = 420;
    low.connect(master);

    for (const [freq, level] of [[55, 0.5], [55.35, 0.45], [82.4, 0.12], [110.2, 0.06]] as const) {
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.value = freq;
      const g = ctx.createGain();
      g.gain.value = level;
      osc.connect(g).connect(low);
      osc.start();
    }

    // Filtered noise: wind under a door.
    const noise = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = noise;
    src.loop = true;
    const band = ctx.createBiquadFilter();
    band.type = "bandpass";
    band.frequency.value = 300;
    band.Q.value = 0.7;
    const ng = ctx.createGain();
    ng.gain.value = 0.05;
    src.connect(band).connect(ng).connect(low);
    src.start();

    // Slow swell, one breath every ~19 s.
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.053;
    const depth = ctx.createGain();
    depth.gain.value = 160;
    lfo.connect(depth).connect(low.frequency);
    lfo.start();

    master.gain.linearRampToValueAtTime(0.09, ctx.currentTime + 4);
    ctxRef.current = ctx;
    masterRef.current = master;
  };

  const toggle = () => {
    if (!on) {
      if (!ctxRef.current) start();
      else {
        void ctxRef.current.resume();
        masterRef.current!.gain.linearRampToValueAtTime(0.09, ctxRef.current.currentTime + 2);
      }
      setOn(true);
    } else {
      const ctx = ctxRef.current!;
      masterRef.current!.gain.linearRampToValueAtTime(0, ctx.currentTime + 1.2);
      window.setTimeout(() => void ctx.suspend(), 1300);
      setOn(false);
    }
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={on}
      aria-label={on ? "Turn ambient sound off" : "Turn ambient sound on"}
      className="font-mono text-[10px] tracking-[0.3em] uppercase text-ash hover:text-bone transition-colors duration-700 cursor-pointer"
    >
      {on ? "sound · on" : "sound · off"}
    </button>
  );
}
