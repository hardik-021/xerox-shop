/**
 * components/DrawnMarks.js
 *
 * Distinct drawn marks made from simple shapes with ink lines:
 * - xerox: A sheet with a folded top-right corner.
 * - cards: A greeting/invitation card with a diagonal ribbon or seal line.
 * - print: A banner hanging between two sturdy poles.
 */
export function SheetWithFoldMark({ className = "w-10 h-10", size = 44 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 44 44"
      fill="none"
      stroke="var(--color-toner)"
      strokeWidth="2"
      strokeLinecap="square"
      strokeLinejoin="miter"
      aria-hidden="true"
      className={className}
    >
      {/* Sheet body with folded corner */}
      <path d="M10 6 H28 L34 12 V38 H10 Z" fill="var(--color-sheet)" />
      {/* Fold triangle */}
      <path d="M28 6 V12 H34" fill="var(--color-desk)" />
      {/* Ink lines representing print text */}
      <line x1="15" y1="18" x2="29" y2="18" strokeWidth="2" />
      <line x1="15" y1="24" x2="29" y2="24" strokeWidth="2" />
      <line x1="15" y1="30" x2="24" y2="30" strokeWidth="2" />
    </svg>
  );
}

export function CardWithRibbonMark({ className = "w-10 h-10", size = 44 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 44 44"
      fill="none"
      stroke="var(--color-toner)"
      strokeWidth="2"
      strokeLinecap="square"
      strokeLinejoin="miter"
      aria-hidden="true"
      className={className}
    >
      {/* Card shape */}
      <rect x="8" y="10" width="28" height="24" fill="var(--color-sheet)" />
      {/* Diagonal ribbon across corner */}
      <polygon points="8,10 18,10 8,20" fill="var(--color-riso-pink)" />
      {/* Inner decorative border line */}
      <rect x="12" y="14" width="20" height="16" stroke="var(--color-toner)" strokeWidth="1" strokeDasharray="2 2" fill="none" />
      {/* Center seal symbol */}
      <circle cx="22" cy="22" r="3" fill="var(--color-riso-yellow)" stroke="var(--color-toner)" strokeWidth="1.5" />
    </svg>
  );
}

export function BannerOnPolesMark({ className = "w-10 h-10", size = 44 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 44 44"
      fill="none"
      stroke="var(--color-toner)"
      strokeWidth="2"
      strokeLinecap="square"
      strokeLinejoin="miter"
      aria-hidden="true"
      className={className}
    >
      {/* Left Pole */}
      <line x1="8" y1="6" x2="8" y2="38" strokeWidth="2.5" />
      <circle cx="8" cy="6" r="2" fill="var(--color-toner)" />
      {/* Right Pole */}
      <line x1="36" y1="6" x2="36" y2="38" strokeWidth="2.5" />
      <circle cx="36" cy="6" r="2" fill="var(--color-toner)" />
      {/* Suspended Banner Sheet */}
      <polygon points="8,12 36,12 36,28 22,25 8,28" fill="var(--color-sheet)" />
      {/* Ink stripe on banner */}
      <line x1="12" y1="18" x2="32" y2="18" stroke="var(--color-riso-blue)" strokeWidth="3" />
      <line x1="14" y1="23" x2="30" y2="23" stroke="var(--color-toner)" strokeWidth="1.5" />
    </svg>
  );
}

export function getGroupMark(slug, size = 44) {
  switch (slug) {
    case "xerox-photo":
      return <SheetWithFoldMark size={size} />;
    case "cards":
      return <CardWithRibbonMark size={size} />;
    case "print":
    default:
      return <BannerOnPolesMark size={size} />;
  }
}
