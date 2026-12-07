"use client";

import { useEffect, useRef, useState } from "react";

const GLYPHS = "ABCDEFGHJKLMNPQRSTUVWXYZ0123456789◈†‡§¶#%&*/<>";

type Props = {
  text: string;
  /** ms before scrambling starts */
  delay?: number;
  /** ms each character takes to settle */
  speed?: number;
  className?: string;
  as?: "span" | "p" | "h1" | "h2";
};

/**
 * Text that decrypts into place. The server renders the real text (so it
 * is readable without JS and by screen readers); the script hides it,
 * scrambles, and resolves one character at a time.
 */
export function Decrypt({ text, delay = 0, speed = 55, className = "", as: Tag = "span" }: Props) {
  const [shown, setShown] = useState(text);
  const [running, setRunning] = useState(false);
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    // Reduced motion: CSS already shows the plain text; nothing to animate.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    let start = 0;
    const timer = window.setTimeout(() => {
      setRunning(true);
      const tick = (t: number) => {
        if (!start) start = t;
        const settled = Math.floor((t - start) / speed);
        let out = "";
        for (let i = 0; i < text.length; i++) {
          const ch = text[i];
          if (ch === " " || i < settled) out += ch;
          else if (i < settled + 6) out += GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
          else out += " ";
        }
        setShown(out);
        if (settled < text.length) raf = requestAnimationFrame(tick);
        else setShown(text);
      };
      raf = requestAnimationFrame(tick);
    }, delay);
    return () => {
      window.clearTimeout(timer);
      cancelAnimationFrame(raf);
    };
  }, [text, delay, speed]);

  return (
    <Tag
      ref={ref as never}
      aria-label={text}
      className={`dec ${running ? "dec-run" : ""} ${className}`}
    >
      <span aria-hidden="true" className="whitespace-pre-wrap">
        {shown}
      </span>
    </Tag>
  );
}
