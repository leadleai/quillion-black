import Link from "next/link";
import { CurrencySwitcher } from "./CurrencySwitcher";

const LINKS = [
  ["About", "/about"],
  ["Pricing", "/pricing"],
  ["Terms", "/terms"],
  ["Privacy", "/privacy"],
  ["Refunds", "/refunds"],
  ["Contact", "/contact"],
] as const;

/** Minimal, nameless. Operator details live only on /contact. */
export function Footer() {
  return (
    <footer className="relative z-10 px-6 pb-6 pt-10">
      <nav
        aria-label="Site"
        className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 font-mono text-[10px] tracking-[0.25em] uppercase text-ash"
      >
        {LINKS.map(([label, href], i) => (
          <span key={href} className="flex items-center gap-4">
            <Link href={href} className="hover:text-bone transition-colors duration-700">
              {label}
            </Link>
            {i < LINKS.length - 1 && <span aria-hidden="true">·</span>}
          </span>
        ))}
        <span aria-hidden="true">·</span>
        <span>© Quillion Black</span>
      </nav>
      <div className="mt-4 flex justify-center">
        <CurrencySwitcher />
      </div>
    </footer>
  );
}
