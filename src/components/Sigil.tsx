/**
 * The Quillion sigil — original mark.
 * A feather quill whose shaft becomes a blade, a sword's crossguard
 * (the "quillon") across it, and an open eye where they meet.
 * The pupil is a vertical slit cut by the shaft itself.
 */
export function Sigil({ className = "", title = "Quillion Black sigil" }: { className?: string; title?: string }) {
  return (
    <svg
      viewBox="0 0 200 260"
      className={className}
      role="img"
      aria-label={title}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.4}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {/* Feather vane — deliberately asymmetric, with a split on the left */}
      <path d="M100 10 C121 38 125 76 104 108" />
      <path d="M100 10 C86 30 80 52 86 66 L92 62 C84 78 88 96 96 108" />
      {/* Barbs */}
      <g strokeWidth={0.8} opacity={0.7}>
        <path d="M100 30 L110 24" />
        <path d="M100 44 L115 36" />
        <path d="M100 58 L117 50" />
        <path d="M100 72 L116 66" />
        <path d="M100 86 L112 82" />
        <path d="M100 40 L91 34" />
        <path d="M100 80 L92 76" />
        <path d="M100 94 L94 91" />
      </g>
      {/* Shaft through the vane */}
      <path d="M100 14 L100 112" strokeWidth={1} />

      {/* Crossguard, broken by the eye, ends curling toward the blade */}
      <path d="M68 128 L44 128 Q34 128 32 140" />
      <path d="M132 128 L156 128 Q166 128 168 140" />
      <path d="M32 140 l-3 4 3 4 3 -4 z" strokeWidth={1} />
      <path d="M168 140 l-3 4 3 4 3 -4 z" strokeWidth={1} />

      {/* The eye */}
      <path d="M66 128 Q100 100 134 128 Q100 156 66 128 Z" />
      <circle cx={100} cy={128} r={11} strokeWidth={0.9} opacity={0.8} />
      <ellipse cx={100} cy={128} rx={3.2} ry={10} fill="var(--blood)" stroke="var(--blood)" />

      {/* Blade, ending in a nib */}
      <path d="M94 150 L94 200 Q94 222 100 248 Q106 222 106 200 L106 150" />
      <circle cx={100} cy={204} r={2.2} strokeWidth={1} />
      <path d="M100 207 L100 240" strokeWidth={0.9} />
      {/* A single drop of ink, off-centre */}
      <circle cx={100} cy={256} r={1.6} fill="var(--blood)" stroke="none" />
    </svg>
  );
}
