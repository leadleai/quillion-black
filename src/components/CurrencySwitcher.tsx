"use client";

import { useSyncExternalStore } from "react";

const CODES = ["INR", "USD", "EUR", "GBP", "AED", "SGD", "AUD", "CAD", "NZD", "CHF", "SAR", "QAR", "MYR", "HKD", "SEK", "ZAR", "NPR", "LKR", "BDT", "JPY"];

const readCookie = () => document.cookie.match(/(?:^|; )qb_cur=([A-Z]{3})/)?.[1] ?? "";
const subscribe = () => () => {};

/** Footer currency switcher. "Auto" follows your approximate location. */
export function CurrencySwitcher() {
  const current = useSyncExternalStore(subscribe, readCookie, () => "");

  const change = async (value: string) => {
    if (value) {
      await fetch("/api/currency", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ currency: value }) });
    } else {
      document.cookie = "qb_cur=; path=/; max-age=0";
    }
    window.location.reload();
  };

  return (
    <label className="flex items-center gap-2">
      <span className="sr-only">Currency</span>
      <select
        value={current}
        onChange={(e) => void change(e.target.value)}
        className="cursor-pointer appearance-none border-b border-ash/40 bg-transparent px-1 font-mono text-[10px] uppercase tracking-[0.2em] text-ash hover:text-bone focus:text-bone focus:outline-none"
      >
        <option value="" className="bg-black">
          Currency · auto
        </option>
        {CODES.map((c) => (
          <option key={c} value={c} className="bg-black">
            {c}
          </option>
        ))}
      </select>
    </label>
  );
}
