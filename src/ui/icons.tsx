/**
 * Arayüz simgeleri: tek renkli (currentColor), 24×24 çizgi simgeler ve nota süresi glifleri.
 * Yazı tipine bağlı Unicode müzik sembolleri her cihazda aynı çizilmediği için süreler SVG ile çizilir.
 */
import type { ReactNode, SVGProps } from 'react';

type P = SVGProps<SVGSVGElement> & { size?: number };

function Svg({ size = 22, children, ...rest }: P & { children: ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...rest}
    >
      {children}
    </svg>
  );
}

export const IconFolder = (p: P) => (
  <Svg {...p}>
    <path d="M3 7.5A1.5 1.5 0 0 1 4.5 6h4.2l2 2h8.8A1.5 1.5 0 0 1 21 9.5v8a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5z" />
  </Svg>
);

export const IconStage = (p: P) => (
  <Svg {...p}>
    <rect x="5" y="3" width="14" height="18" rx="1.5" />
    <path d="M8 8h8M8 11h8M8 14h5" />
    <path d="M2.5 9.5 1 12l1.5 2.5M21.5 9.5 23 12l-1.5 2.5" />
  </Svg>
);

export const IconTuner = (p: P) => (
  <Svg {...p}>
    <path d="M9 3v7a3 3 0 0 0 6 0V3M12 13v8M9 21h6" />
  </Svg>
);

export const IconMore = (p: P) => (
  <Svg {...p}>
    <circle cx="5" cy="12" r="1.4" fill="currentColor" />
    <circle cx="12" cy="12" r="1.4" fill="currentColor" />
    <circle cx="19" cy="12" r="1.4" fill="currentColor" />
  </Svg>
);

export const IconPen = (p: P) => (
  <Svg {...p}>
    <path d="M4 20l1-4L16.5 4.5a2.1 2.1 0 0 1 3 3L8 19z" />
    <path d="M14.5 6.5l3 3" />
  </Svg>
);

export const IconList = (p: P) => (
  <Svg {...p}>
    <path d="M9 6h11M9 12h11M9 18h11" />
    <path d="M4 5.5v1M4 11.5v1M4 17.5v1" strokeWidth={2.5} />
  </Svg>
);

export const IconNew = (p: P) => (
  <Svg {...p}>
    <path d="M14 3H7a1.5 1.5 0 0 0-1.5 1.5v15A1.5 1.5 0 0 0 7 21h10a1.5 1.5 0 0 0 1.5-1.5V7.5z" />
    <path d="M14 3v4.5h4.5M12 11v6M9 14h6" />
  </Svg>
);

export const IconUndo = (p: P) => (
  <Svg {...p}>
    <path d="M9 14 4 9l5-5" />
    <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
  </Svg>
);

export const IconRedo = (p: P) => (
  <Svg {...p}>
    <path d="m15 14 5-5-5-5" />
    <path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13" />
  </Svg>
);

export const IconMic = (p: P) => (
  <Svg {...p}>
    <rect x="9" y="3" width="6" height="11" rx="3" />
    <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7" />
  </Svg>
);

export const IconCamera = (p: P) => (
  <Svg {...p}>
    <path d="M4.5 7.5h3l1.6-2.5h5.8l1.6 2.5h3A1.5 1.5 0 0 1 21 9v9a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18V9a1.5 1.5 0 0 1 1.5-1.5z" />
    <circle cx="12" cy="13" r="3.6" />
  </Svg>
);

export const IconSliders = (p: P) => (
  <Svg {...p}>
    <path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1" />
    <circle cx="15" cy="6" r="2" />
    <circle cx="9" cy="12" r="2" />
    <circle cx="17" cy="18" r="2" />
  </Svg>
);

export const IconShare = (p: P) => (
  <Svg {...p}>
    <path d="M12 15V3.5M7.5 8 12 3.5 16.5 8" />
    <path d="M8 11H6.5A1.5 1.5 0 0 0 5 12.5v7A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5v-7a1.5 1.5 0 0 0-1.5-1.5H16" />
  </Svg>
);

export const IconPlay = (p: P) => (
  <Svg {...p} fill="currentColor" stroke="none">
    <path d="M7.5 4.6v14.8a.8.8 0 0 0 1.2.7l11.6-7.4a.8.8 0 0 0 0-1.4L8.7 3.9a.8.8 0 0 0-1.2.7z" />
  </Svg>
);

export const IconStop = (p: P) => (
  <Svg {...p} fill="currentColor" stroke="none">
    <rect x="6" y="6" width="12" height="12" rx="1.5" />
  </Svg>
);

export const IconMetronome = (p: P) => (
  <Svg {...p}>
    <path d="M9.2 3.5h5.6L19 20.5H5z" />
    <path d="M12 16.5 16.5 6M7 16.5h10" />
  </Svg>
);

export const IconChord = (p: P) => (
  <Svg {...p}>
    <ellipse cx="8.5" cy="18" rx="3" ry="2.2" transform="rotate(-20 8.5 18)" fill="currentColor" />
    <ellipse cx="8.5" cy="12.5" rx="3" ry="2.2" transform="rotate(-20 8.5 12.5)" fill="currentColor" />
    <path d="M11.3 17V4" />
    <path d="M15 5h5M15 9h4" />
  </Svg>
);

export const IconCount = (p: P) => (
  <Svg {...p}>
    <path d="M4 18V6M20 18V6" />
    <path d="M8.5 9.5h2v5M8.5 14.5h4M14.5 10a1.6 1.6 0 1 1 1.8 2.2l-2 2.3h3.5" strokeWidth={1.5} />
  </Svg>
);

export const IconSun = (p: P) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" />
  </Svg>
);

export const IconMoon = (p: P) => (
  <Svg {...p}>
    <path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z" />
  </Svg>
);

export const IconContrast = (p: P) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M12 3.5a8.5 8.5 0 0 1 0 17z" fill="currentColor" />
  </Svg>
);

export const IconMinus = (p: P) => (
  <Svg {...p}>
    <path d="M6 12h12" />
  </Svg>
);

export const IconPlus = (p: P) => (
  <Svg {...p}>
    <path d="M12 6v12M6 12h12" />
  </Svg>
);

export const IconClose = (p: P) => (
  <Svg {...p}>
    <path d="m6 6 12 12M18 6 6 18" />
  </Svg>
);

export const IconBackspace = (p: P) => (
  <Svg {...p}>
    <path d="M8.5 5H20a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H8.5L3 12z" />
    <path d="m11.5 9.5 5 5M16.5 9.5l-5 5" />
  </Svg>
);

export const IconCheck = (p: P) => (
  <Svg {...p}>
    <path d="m5 12.5 4.5 4.5L19 7.5" />
  </Svg>
);

export const IconArrow = ({ dir, ...p }: P & { dir: 'left' | 'right' | 'up' | 'down' }) => {
  const r = { left: 180, right: 0, up: -90, down: 90 }[dir];
  return (
    <Svg {...p}>
      <path d="M5 12h13M13 6.5l5.5 5.5-5.5 5.5" transform={`rotate(${r} 12 12)`} />
    </Svg>
  );
};

/** Sol anahtarlı uygulama işareti (yuvarlatılmış kare içinde). */
export const LogoMark = ({ size = 30 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" focusable="false">
    <rect width="32" height="32" rx="7" fill="var(--brand)" />
    <g stroke="#fff" strokeWidth="0.9" opacity="0.55">
      <path d="M5 12h22M5 15.5h22M5 19h22M5 22.5h22M5 26h22" />
    </g>
    <path
      d="M17.6 4.2c-2.3 1.4-3.5 3.9-3.1 6.6l2.6 15.4c.3 1.9-.9 3.2-2.4 3.2-1.2 0-2-.8-2-1.8 0-1 .8-1.7 1.7-1.7M15.4 12.6c-3.6 2.3-5.2 4.4-5.2 6.9 0 3 2.5 4.9 5.6 4.9 3 0 5-1.9 5-4.3 0-2.4-1.8-3.9-3.9-3.9-2.2 0-3.6 1.5-3.6 3.2M17.6 4.2c1.2 2.2.4 5.5-2.2 8.4"
      fill="none"
      stroke="#fff"
      strokeWidth="1.7"
      strokeLinecap="round"
    />
  </svg>
);

/* ---- Nota süresi glifleri ---- */

const HEAD = { cx: 10, cy: 17.2, rx: 4.1, ry: 2.9 };

function Head({ hollow }: { hollow?: boolean }) {
  return (
    <ellipse
      {...HEAD}
      transform={`rotate(-22 ${HEAD.cx} ${HEAD.cy})`}
      fill={hollow ? 'none' : 'currentColor'}
      stroke="currentColor"
      strokeWidth={hollow ? 1.6 : 0}
    />
  );
}

const STEM_X = 13.75;

function Flags({ n }: { n: number }) {
  return (
    <>
      {Array.from({ length: n }, (_, i) => {
        const y = 3.2 + i * 3.4;
        return <path key={i} d={`M${STEM_X} ${y}c.4 2.6 4.6 3.4 4.4 7.4`} fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" />;
      })}
    </>
  );
}

/** Süre glifi: 1 birlik, 2 ikilik, 4 dörtlük, 8, 16, 32. */
export function DurGlyph({ base, size = 26 }: { base: 1 | 2 | 4 | 8 | 16 | 32 | 64; size?: number }) {
  const flags = base >= 8 ? Math.log2(base) - 2 : 0;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false" className="durglyph">
      {base === 1 ? (
        <ellipse cx="12" cy="13" rx="5.2" ry="3.5" fill="none" stroke="currentColor" strokeWidth={2.2} transform="rotate(-12 12 13)" />
      ) : (
        <>
          <Head hollow={base === 2} />
          <path d={`M${STEM_X} 16.2V${flags > 2 ? 2.4 : 3.2}`} stroke="currentColor" strokeWidth={1.4} strokeLinecap="round" />
          <Flags n={Math.min(3, flags)} />
        </>
      )}
    </svg>
  );
}

/** Nokta (noktalı süre). */
export const DotGlyph = ({ size = 26 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <ellipse {...HEAD} transform={`rotate(-22 ${HEAD.cx} ${HEAD.cy})`} fill="currentColor" opacity="0.28" />
    <circle cx="18.2" cy="16.4" r="2" fill="currentColor" />
  </svg>
);

/** Dörtlük es. */
export const RestGlyph = ({ size = 26 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <path
      d="M10.2 3.2 14.6 8.4c-1.9 1.6-2.4 3.4-.2 5.8l-3.6-.6c-1.6 0-2.4 1.2-1.3 3.1l1 1.6c-3-1.2-3.9-4.3-1.4-5.8l2.7.3c-2-2.4-1.6-4.4.4-5.8l-2.6-3z"
      fill="currentColor"
    />
  </svg>
);

/** Triole: köşeli ayraç üstünde 3. */
export const TupletGlyph = ({ size = 26 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <path d="M4 12V8.5h4.5M15.5 8.5H20V12" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" />
    <text x="12" y="12.2" textAnchor="middle" fontSize="9.5" fontStyle="italic" fontWeight="700" fontFamily="Georgia, 'Times New Roman', serif" fill="currentColor">
      3
    </text>
    <ellipse cx="6" cy="19" rx="2.1" ry="1.5" fill="currentColor" transform="rotate(-22 6 19)" />
    <ellipse cx="12" cy="19" rx="2.1" ry="1.5" fill="currentColor" transform="rotate(-22 12 19)" />
    <ellipse cx="18" cy="19" rx="2.1" ry="1.5" fill="currentColor" transform="rotate(-22 18 19)" />
  </svg>
);

/** Bağ eğrisi. */
export const TieGlyph = ({ size = 26 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <ellipse cx="5.5" cy="16" rx="2.4" ry="1.7" fill="currentColor" transform="rotate(-22 5.5 16)" />
    <ellipse cx="18.5" cy="16" rx="2.4" ry="1.7" fill="currentColor" transform="rotate(-22 18.5 16)" />
    <path d="M6 12.6c3.2-3.4 8.8-3.4 12 0-3.4-2-8.6-2-12 0z" fill="currentColor" stroke="currentColor" strokeWidth={0.8} strokeLinejoin="round" />
  </svg>
);
