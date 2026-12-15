import { createContext, useContext, type CSSProperties, type ReactNode } from "react";
import { useScale, useWidth } from "../nest/flow";

// The reforma case study lays out like the nest one: copy is real text in the
// Figma text styles at its true size; pictures and the space between blocks
// scale with the content column (1044 wide in Figma).

export const asset = (name: string) => `/assets/reforma/${name}`;

// The scale a `Scaled` box is drawn at, for its children's drag maths.
const BoxScale = createContext(1);
export const useBoxScale = () => useContext(BoxScale);

// A `w` x `h` piece of the Figma frame drawn at the page's scale (or smaller,
// if its space is narrower). Children use the piece's own coordinates.
export function Scaled({
  w,
  h,
  children,
  className = "",
  style,
  clip,
}: {
  w: number;
  h: number;
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
  clip?: boolean;
}) {
  const page = useScale();
  const [ref, width] = useWidth<HTMLDivElement>();
  const scale = width > 0 ? Math.min(page, width / w) : page;
  return (
    <div className={`w-full ${className}`} ref={ref} style={style}>
      <div className="relative" style={{ width: w * scale, height: h * scale, overflow: clip ? "hidden" : undefined }}>
        <div className="absolute top-0 left-0 origin-top-left" style={{ width: w, height: h, transform: `scale(${scale})` }}>
          <BoxScale.Provider value={scale}>{children}</BoxScale.Provider>
        </div>
      </div>
    </div>
  );
}

// "pitch": [ Eyebrow ], section title, body copy, at Figma's spacing.
export function Pitch({ eyebrow, title, body }: { eyebrow?: string; title: string; body?: string }) {
  return (
    <div className="nm flex flex-col text-black">
      {eyebrow && <p className="type-subtitle">{eyebrow}</p>}
      <p className={`type-section ${eyebrow ? "mt-[12px]" : ""}`}>{title}</p>
      {body && <p className="mt-[10px] max-w-[1024px] type-body">{body}</p>}
    </div>
  );
}

// A section title on the left and its copy beside it, in Figma's columns
// (title 248 wide, copy from x 280) at the page's scale.
export function SideBySide({ title, body, aside }: { title: string; body: string; aside?: ReactNode }) {
  const scale = useScale();
  return (
    <div className="nm flex items-start text-black" style={{ columnGap: 32 * scale }}>
      {/* One line: Figma's 248 column, wider if the title needs it. */}
      <p className="shrink-0 type-section whitespace-nowrap" style={{ minWidth: Math.max(180, 248 * scale) }}>
        {title}
      </p>
      <p className="mt-[2px] min-w-0 flex-1 type-body" style={{ maxWidth: 760 }}>
        {body}
      </p>
      {aside}
    </div>
  );
}
