import { useEffect, useRef, useState, type ReactNode } from "react";
import { CroppedVideo, FINAL_VIDEOS } from "./NestComponents";
import { PILLS, type Pill } from "./Pills";
import { Art, COLUMN_W, COLUMN_X, Frame, copy, useScale, type Rect } from "./flow";

// The feature rows: the five teasers under the overview and the six final
// product features, each a graphic with a coloured pill and copy. They keep
// Figma's composition at every window size: graphics, pills and copy all
// scale with the page together, so each pill keeps its shape. As a row comes
// on screen its pill grows out sideways from behind its graphic and the copy
// slides in after it, from the same side.
//
// Layers, bottom to top: the pills; each feature's graphic, exported from
// Figma with a transparent background (shadows and all, so a pill
// sits under it naturally); the videos and what sits over them; then
// the copy.

type Feature = {
  pill: number;
  // The graphic: its export and its box in the frame.
  art: Rect;
  title: { y: number };
  body: { y: number };
  // Teasers hold their title in the pill too; final features have it beside.
  titleInPill: boolean;
  video?: number;
  above?: readonly [file: string, x: number, y: number, w: number, h: number];
};

export const TEASERS: Feature[] = [
  { pill: 0, art: [354.85, 1681.47, 623, 505.5], title: { y: 1886 }, body: { y: 1930 }, titleInPill: true },
  { pill: 1, art: [874, 2177.37, 599.87, 526.65], title: { y: 2393 }, body: { y: 2437 }, titleInPill: true },
  { pill: 2, art: [358.31, 2709.79, 633.2, 535.21], title: { y: 2930 }, body: { y: 2974 }, titleInPill: true },
  { pill: 3, art: [840.48, 3222.61, 588.45, 608.97], title: { y: 3482 }, body: { y: 3526 }, titleInPill: true },
  { pill: 4, art: [354.02, 3817.63, 624.48, 531.24], title: { y: 4026 }, body: { y: 4070 }, titleInPill: true },
];

export const FINALS: Feature[] = [
  { pill: 5, art: [362, 13916, 1044, 585], title: { y: 14220 }, body: { y: 14222 }, titleInPill: false, video: 0 },
  { pill: 6, art: [362, 14529, 1114, 444], title: { y: 14729 }, body: { y: 14731 }, titleInPill: false, video: 1 },
  { pill: 7, art: [330, 14836, 1076, 431], title: { y: 15031 }, body: { y: 15033 }, titleInPill: false, video: 2, above: ["meeting-block.png", 617, 15139.4, 104.7, 57] },
  { pill: 8, art: [362, 15292.5, 1044, 505.5], title: { y: 15504 }, body: { y: 15506 }, titleInPill: false, video: 3 },
  { pill: 9, art: [362, 15782, 1096, 439], title: { y: 16005 }, body: { y: 16007 }, titleInPill: false, video: 4, above: ["eco-leaf-cutout.png", 1103.3, 16098.1, 62.4, 44.7] },
  { pill: 10, art: [371, 16183, 1044, 591], title: { y: 16501 }, body: { y: 16503 }, titleInPill: false, video: 5, above: ["rewards-popup.png", 520, 16568, 187.5, 201] },
];

const SLOW = "cubic-bezier(0.22, 1, 0.36, 1)";
const GROW_MS = 1250;
const GROW_DELAY_MS = 300;
const TEXT_DELAY_MS = 750;
const TEXT_SHIFT = 40;

// Becomes true once (half of) the element is on screen; `settled` follows
// once its entrance has played, after which it just follows the window.
function useShown<T extends Element>() {
  const ref = useRef<T>(null);
  const [shown, setShown] = useState(false);
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShown(true);
          observer.disconnect();
        }
      },
      { threshold: 0.5 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (!shown) return;
    const timer = window.setTimeout(() => setSettled(true), GROW_DELAY_MS + GROW_MS + 100);
    return () => window.clearTimeout(timer);
  }, [shown]);
  return [ref, shown, settled] as const;
}

// Copy for a pill: placed at its Figma x, centred on the pill, at the page's
// scale with Figma's line breaks (like the graphics, it shrinks with the
// window so the row keeps its composition), sliding in from the pill's side
// once the pill has grown.
function Copy({
  x,
  center,
  scale,
  origin,
  shown,
  from,
  children,
}: {
  x: number;
  center: number;
  scale: number;
  origin: Rect;
  shown: boolean;
  from: Pill["from"];
  children: ReactNode;
}) {
  const shift = from === "left" ? -TEXT_SHIFT : TEXT_SHIFT;
  return (
    <div
      className="absolute"
      style={{
        zIndex: 2,
        left: (x - origin[0]) * scale,
        top: center,
        translate: shown ? "0 -50%" : `${shift * scale}px -50%`,
        opacity: shown ? 1 : 0,
        transition: `opacity 900ms ${SLOW} ${TEXT_DELAY_MS}ms, translate 1100ms ${SLOW} ${TEXT_DELAY_MS}ms`,
      }}
    >
      <div style={{ zoom: scale, width: "max-content", whiteSpace: "pre-line" }}>{children}</div>
    </div>
  );
}

function Row({ feature, scale, origin }: { feature: Feature; scale: number; origin: Rect }) {
  const pill = PILLS[feature.pill];
  const [ref, shown, settled] = useShown<HTMLDivElement>();
  const title = copy(feature.title.y);
  const body = copy(feature.body.y);

  // The pill, in page pixels: its Figma box at the page's scale. The copy
  // scales with it, so it always fits and the pill keeps Figma's shape.
  const center = (pill.y + pill.h / 2 - origin[1]) * scale;
  const height = pill.h * scale;
  const width = pill.w * scale;
  const left = (pill.x - origin[0]) * scale;
  const grown = shown ? width : height;

  return (
    <>
      <div
        className="absolute"
        ref={ref}
        style={{
          zIndex: 0,
          left: pill.from === "left" ? left : left + width - grown,
          top: center - height / 2,
          width: grown,
          height,
          background: pill.color,
          // Figma caps each corner at half the short side.
          borderRadius: pill.radii.map((r) => `${Math.min(r * scale, height / 2)}px`).join(" "),
          opacity: shown ? 1 : 0,
          // Once grown it simply follows the window's size, with no animation.
          transition: settled ? "none" : `width ${GROW_MS}ms ${SLOW} ${GROW_DELAY_MS}ms, left ${GROW_MS}ms ${SLOW} ${GROW_DELAY_MS}ms, opacity 300ms ease-out ${GROW_DELAY_MS}ms`,
        }}
      />
      {feature.titleInPill ? (
        <Copy center={center} from={pill.from} origin={origin} scale={scale} shown={shown} x={title.x}>
          <div className="nm flex flex-col gap-[6px] text-black">
            <p className="type-section">{title.lines}</p>
            <p className="type-body">{body.lines}</p>
          </div>
        </Copy>
      ) : (
        <>
          <Copy center={center} from={pill.from} origin={origin} scale={scale} shown={shown} x={title.x}>
            <p className="nm type-section text-black">{title.lines}</p>
          </Copy>
          <Copy center={center} from={pill.from} origin={origin} scale={scale} shown={shown} x={body.x}>
            <p className="nm type-body text-black">{body.lines}</p>
          </Copy>
        </>
      )}
    </>
  );
}

// Feature n of TEASERS is graphic-teaser-(n+1); of FINALS, graphic-final-(n+1).
export function FeatureRows({ features, rect, name }: { features: Feature[]; rect: Rect; name: "teaser" | "final" }) {
  const scale = useScale();
  // `rect` spans the column; graphics may overhang it as they do in Figma.
  const frame: Rect = [COLUMN_X, rect[1], COLUMN_W, rect[3]];
  const overlay = { position: "absolute", top: 0, left: 0 } as const;
  return (
    <div className="relative" style={{ height: frame[3] * scale }}>
      {/* Pills (z 0) and their copy (z 2)... */}
      {features.map((feature) => (
        <Row feature={feature} key={feature.pill} origin={frame} scale={scale} />
      ))}
      {/* ...with the graphics, their videos and what sits over those between
          them (z 1). */}
      <Frame className="pointer-events-none" rect={frame} scale={scale} style={{ ...overlay, zIndex: 1 }}>
        {features.map((feature, i) => (
          <div key={feature.pill}>
            <Art rect={feature.art} src={`/assets/nest/flow/graphic-${name}-${i + 1}.webp`} />
            {feature.video !== undefined && <CroppedVideo top={FINAL_VIDEOS[feature.video].box[1]} video={FINAL_VIDEOS[feature.video]} />}
            {feature.above && (
              <Art rect={[feature.above[1], feature.above[2], feature.above[3], feature.above[4]]} src={`/assets/nest/videos/${feature.above[0]}`} />
            )}
          </div>
        ))}
      </Frame>
    </div>
  );
}
