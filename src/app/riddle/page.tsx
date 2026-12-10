import Link from "next/link";
import { isOperator, riddleAccess } from "@/lib/riddle/access";
import { opensAt } from "@/lib/riddle/content";
import { Folio } from "./Folio";
import { RiddleResend } from "./RiddleResend";
import { istDate } from "./when";

/**
 * The Riddle's only entrance: the poster. Registered participants only.
 */
export default async function RiddleEntrance() {
  const reg = await riddleAccess();

  if (!reg) {
    return (
      <section className="mx-auto w-full max-w-lg px-6 py-24 font-normal sm:py-28">
        <p className="font-mono text-[10px] uppercase tracking-[0.5em] text-ash">The Riddle</p>
        <h1 className="mt-6 font-serif text-3xl font-light italic leading-snug text-bone">This door opens only for the sealed.</h1>
        <p className="mt-6 font-mono text-[12px] leading-relaxed text-ash">
          The Riddle is for those who scored 90 or more and registered. If that is you and this device does not know you yet, enter the
          email you registered with and your way in will be sent there.
        </p>
        <RiddleResend />
        <p className="mt-14 font-mono text-[11px] text-ash">
          Not yet sealed? <Link href="/" className="quiet-link">Begin at the beginning</Link>.
        </p>
      </section>
    );
  }

  const start = opensAt("start");
  if (start && !(await isOperator())) {
    return (
      <Folio title="The hour has not come">
        <p className="text-center italic text-ash">
          The Order has not yet opened its doors. Return on <span className="not-italic text-bone">{istDate(start)}</span>.
        </p>
        <p className="mt-8 text-center font-mono text-[12px] tracking-[0.2em] text-ash">{reg.participant_id}</p>
      </Folio>
    );
  }

  return (
    <section className="mx-auto w-full max-w-[760px] px-6 pt-20 pb-24 text-center">
      {/* eslint-disable-next-line @next/next/no-img-element -- the file itself is the puzzle; it must be served byte for byte */}
      <img
        src="/riddle/poster.png"
        width={900}
        height={1260}
        alt="A poster: two overlapping circles, the numeral IX, and a Latin motto."
        className="hm-flicker mx-auto block h-auto w-full max-w-[520px] border border-[#3a2f1d] shadow-[0_0_60px_#000]"
      />
      <p className="mt-14 text-[15px] italic text-ash/70">Found affixed to a wall. Posted without comment.</p>
      <p className="mt-36 text-[12px] italic text-ash/50">An image is more than its picture. Ask the file what else it is carrying.</p>
    </section>
  );
}
