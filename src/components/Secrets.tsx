"use client";

import { useEffect, useState } from "react";

/** For whoever opens the console. */
export function ConsoleGreeting() {
  useEffect(() => {
    const g = window as unknown as { __qbGreeted?: boolean };
    if (g.__qbGreeted) return;
    g.__qbGreeted = true;
    console.log(
      "%c◈ QUILLION BLACK",
      "color:#e8e4dc;background:#000;font:300 14px 'IBM Plex Mono',monospace;letter-spacing:6px;padding:10px 16px;border-left:3px solid #8b0000",
    );
    console.log(
      "%cYou opened the console. Most never do.\nCuriosity is the first test. You may already be taking it.\n\nThe cursor is not blinking at random.",
      "color:#8f8a82;font:12px 'IBM Plex Mono',monospace;line-height:1.7",
    );
  }, []);
  return null;
}

const SEQUENCE = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];

/** The old sequence reveals one more line. */
export function Konami() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    let i = 0;
    const onKey = (e: KeyboardEvent) => {
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      i = k === SEQUENCE[i] ? i + 1 : k === SEQUENCE[0] ? 1 : 0;
      if (i === SEQUENCE.length) {
        setOpen(true);
        i = 0;
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  if (!open) return null;
  return (
    <p role="status" className="fade-late mt-10 font-mono text-[11px] tracking-[0.3em] text-blood" style={{ animationDuration: "3s" }}>
      THE CURIOUS ARE REMEMBERED. THE RIDDLE WILL ASK FOR YOU BY NAME.
    </p>
  );
}
