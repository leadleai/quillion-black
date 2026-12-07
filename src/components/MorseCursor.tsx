"use client";

import { useEffect, useState } from "react";

/*
 * The cursor is not blinking at random.
 * Light on = signal. One unit = 170 ms.
 * Dot 1, dash 3, gap inside a letter 1, between letters 3, between words 7.
 */
const MESSAGE = "READ THE SOURCE";
const UNIT = 170;

const MORSE: Record<string, string> = {
  A: ".-", B: "-...", C: "-.-.", D: "-..", E: ".", F: "..-.", G: "--.", H: "....",
  I: "..", J: ".---", K: "-.-", L: ".-..", M: "--", N: "-.", O: "---", P: ".--.",
  Q: "--.-", R: ".-.", S: "...", T: "-", U: "..-", V: "...-", W: ".--", X: "-..-",
  Y: "-.--", Z: "--..",
};

/** [lit, units] pairs for one full transmission, ending in a long silence. */
function timeline(msg: string): Array<[boolean, number]> {
  const steps: Array<[boolean, number]> = [];
  const words = msg.split(" ");
  words.forEach((word, wi) => {
    [...word].forEach((ch, ci) => {
      [...MORSE[ch]].forEach((sym, si) => {
        steps.push([true, sym === "." ? 1 : 3]);
        if (si < MORSE[ch].length - 1) steps.push([false, 1]);
      });
      if (ci < word.length - 1) steps.push([false, 3]);
    });
    if (wi < words.length - 1) steps.push([false, 7]);
  });
  steps.push([false, 21]);
  return steps;
}

export function MorseCursor() {
  const [lit, setLit] = useState(true);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const steps = timeline(MESSAGE);
    let i = 0;
    let timer = 0;
    const next = () => {
      const [on, units] = steps[i];
      setLit(on);
      i = (i + 1) % steps.length;
      timer = window.setTimeout(next, units * UNIT);
    };
    // Begin after the page has settled, from darkness.
    timer = window.setTimeout(next, 4200);
    return () => window.clearTimeout(timer);
  }, []);

  return <span className="cursor" data-off={!lit} aria-hidden="true" />;
}
