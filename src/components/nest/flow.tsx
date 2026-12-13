import { createContext, useContext, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { NEST_TEXT } from "../../site/nestText";

// The nest case study lays out like a normal page: its copy is real text in
// the Figma text styles at their true size, wrapping in a column that narrows
// with the window. Only the pictures scale: each is a slice of the 1506-wide
// Figma frame (`Rect`, in frame coordinates) drawn to fit the space it has,
// with its live parts (videos, animations) placed at their frame coordinates.

export type Rect = readonly [x: number, y: number, w: number, h: number];

// The content column in the Figma frame.
export const COLUMN_X = 362;
export const COLUMN_W = 1044;
// How far the feature graphics reach past the column in Figma (to x 330 and
// x 1476).
const OVERHANG_LEFT = 32;
const OVERHANG_RIGHT = 70;

// The page's scale: the content column's width over its Figma width (1 at the
// Figma's 1506 window, smaller in narrower windows). Pictures and the space
// between blocks use it; text never does.
const ScaleContext = createContext(1);
export const ScaleProvider = ScaleContext.Provider;
export const useScale = () => useContext(ScaleContext);

// An element's width, kept up to date as the window resizes.
export function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    setWidth(el.getBoundingClientRect().width);
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
}

// A slice of the frame drawn at `scale`. Children use frame coordinates.
// `clip` crops to the slice ("y" crops top and bottom, and leaves the few
// pixels Figma's graphics overhang the column at either side).
export function Frame({
  rect,
  scale,
  clip,
  children,
  className = "",
  style,
}: {
  rect: Rect;
  scale: number;
  clip?: boolean | "y";
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
}) {
  const [x, y, w, h] = rect;
  return (
    <div
      className={`relative ${className}`}
      style={{
        width: w * scale,
        height: h * scale,
        overflow: clip === true ? "hidden" : undefined,
        clipPath: clip === "y" ? `inset(0 ${-OVERHANG_RIGHT * scale}px 0 ${-OVERHANG_LEFT * scale}px)` : undefined,
        ...style,
      }}
    >
      <div className="absolute top-0 left-0 origin-top-left" style={{ width: w, height: h, transform: `scale(${scale})` }}>
        <div className="absolute" style={{ left: -x, top: -y }}>
          {children}
        </div>
      </div>
    </div>
  );
}

// A slice drawn at the page's scale (or smaller, if its space is narrower).
export function Fit({
  rect,
  clip,
  center,
  children,
  className = "",
}: {
  rect: Rect;
  clip?: boolean | "y";
  center?: boolean;
  children: ReactNode;
  className?: string;
}) {
  const page = useScale();
  const [ref, width] = useWidth<HTMLDivElement>();
  const scale = Math.min(page, width / rect[2]);
  return (
    <div className={`w-full ${center ? "flex justify-center" : ""} ${className}`} ref={ref}>
      {width > 0 && (
        <Frame clip={clip} rect={rect} scale={scale}>
          {children}
        </Frame>
      )}
    </div>
  );
}

// A picture placed at its frame rectangle.
export function Art({ src, rect, eager }: { src: string; rect: Rect; eager?: boolean }) {
  const [x, y, w, h] = rect;
  return (
    <img
      alt=""
      className="pointer-events-none absolute block max-w-none select-none"
      decoding="async"
      draggable={false}
      loading={eager ? "eager" : "lazy"}
      src={src}
      style={{ left: x, top: y, width: w, height: h }}
    />
  );
}

// The rendered Figma page (graphics only, no copy), in slices between its
// blocks; a Frame shows whichever parts fall inside it.
const PLATE_CUTS = [
  0, 1002, 1454, 4798, 5711, 7319, 8197, 8894, 9078, 9624, 9825, 10545, 11265, 12002, 12841, 13755, 13937, 14515,
  15280, 16814, 17412, 18065, 18526,
];
export function Plate({ from, to }: { from: number; to: number }) {
  return (
    <>
      {PLATE_CUTS.slice(0, -1).map((top, i) => {
        const bottom = PLATE_CUTS[i + 1];
        if (bottom <= from || top >= to) return null;
        return (
          <Art
            key={top}
            rect={[0, top, 1506, bottom - top]}
            src={`/assets/nest/plate/block-${String(i).padStart(2, "0")}.webp`}
          />
        );
      })}
    </>
  );
}

// The page's copy, looked up by its frame y (and x when two share a line).
// Figma's line breaks are dropped so the text wraps to the column.
export function copy(y: number, x?: number) {
  const item = NEST_TEXT.find((t) => Math.abs(t.y - y) < 1 && (x === undefined || Math.abs(t.x - x) < 1));
  if (!item) throw new Error(`No nest copy at ${x ?? "?"}, ${y}`);
  // `lines` keeps Figma's breaks, for places that show them when they fit.
  return { ...item, text: item.text.replace(/\n/g, " "), lines: item.text };
}

// "pitch": [ Eyebrow ], section title, body copy.
export function Pitch({ eyebrow, title, body }: { eyebrow?: number; title: number; body?: number }) {
  const heading = copy(title);
  const paragraph = body === undefined ? undefined : copy(body);
  return (
    <div className="nm flex flex-col text-black">
      {eyebrow !== undefined && <p className="type-subtitle">{copy(eyebrow).text}</p>}
      <p className={`type-section ${eyebrow !== undefined ? "mt-[12px]" : ""}`} style={{ maxWidth: heading.w }}>
        {heading.text}
      </p>
      {paragraph && (
        <p className="mt-[10px] type-body" style={{ maxWidth: paragraph.w }}>
          {paragraph.text}
        </p>
      )}
    </div>
  );
}

// A section title on the left and its copy beside it ("Uncovering a
// pattern"), in Figma's columns at the page's scale.
export function SideBySide({ title, body }: { title: number; body: number }) {
  const scale = useScale();
  return (
    <div className="nm grid gap-y-[12px] text-black" style={{ gridTemplateColumns: `${280 * scale}px minmax(0, ${760 * scale}px)` }}>
      <p className="type-section pr-[16px]">{copy(title).text}</p>
      <p className="mt-[2px] type-body">{copy(body).text}</p>
    </div>
  );
}
