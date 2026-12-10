/** The frame every page of the Order shares. */
export function Folio({ title, folio, children, foot }: { title: string; folio?: string; children: React.ReactNode; foot?: React.ReactNode }) {
  return (
    <article className="mx-auto w-full max-w-[760px] px-6 pt-20 pb-24 sm:pt-24">
      <header className="mb-10 text-center">
        <p className="font-mono text-[11px] uppercase tracking-[0.4em] text-gold">Ordo Horae Nonae</p>
        <h1 className="mt-4 font-serif text-[30px] font-light leading-tight tracking-wide text-bone sm:text-[36px]">{title}</h1>
        {folio && <p className="mt-1 italic text-ash">{folio}</p>}
      </header>
      {children}
      <footer className="mt-16 text-center text-[15px] italic text-ash/70">
        Quod latet, lucet.
        {foot}
      </footer>
    </article>
  );
}
