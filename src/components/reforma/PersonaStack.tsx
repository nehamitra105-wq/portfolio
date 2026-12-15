import { useRef, useState, type PointerEvent } from "react";
import { asset, Scaled, useBoxScale } from "./kit";

// "persona card flip" (771 x 423): a pile of three cards. The two gray sheets
// under the top card are the other personas, face down: each card sits in
// one of the three places, and only the top one shows its face. The top card
// straightens when hovered; dragged down far enough it goes to the back of the
// pile (turning gray), and the card under it comes up, showing its face.
const W = 771;
const H = 423;
const CARD = { w: 730, h: 365 };
// Top, middle and back of the pile, from Figma.
const PLACES = [
  { cx: 384, cy: 206, tilt: -1.7, shade: "#fafafa", hidden: false },
  { cx: 397.5, cy: 218, tilt: 2.8, shade: "#f2f2f2", hidden: true },
  { cx: 379, cy: 212.5, tilt: -4.8, shade: "#e9e9e9", hidden: true },
];
// Cassidy (Figma's card 3) first, then Lacy and Dara.
const PERSONAS = [
  { src: "persona-3", name: "Cassidy, the casual explorer" },
  { src: "persona-1", name: "Lacy, the beginner learner" },
  { src: "persona-2", name: "Dara, data obsessed" },
];
// The pile is drawn on a transparent stage this much bigger than its box
// on every side, on its own layer, and a dragged card is kept inside it.
// Chrome left stale copies of a card dragged outside the box (and let go
// before it went back) wherever it had been; inside one layer that covers
// the card's whole range, every frame is redrawn cleanly.
const STAGE = { x: 420, y: 260 };
const clamp = (v: number, m: number) => Math.max(-m, Math.min(m, v));
const SEND_BACK = 110; // px down (in Figma px) that sends the card back
const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";

function Pile() {
  const scale = useBoxScale();
  const [order, setOrder] = useState([0, 1, 2]);
  const [hover, setHover] = useState(false);
  const [drag, setDrag] = useState<{ x: number; y: number } | null>(null);
  // The card that just went back, still easing into place behind the pile.
  const [settling, setSettling] = useState<{ index: number; x: number; y: number } | null>(null);
  const start = useRef({ x: 0, y: 0 });

  const onDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    start.current = { x: event.clientX, y: event.clientY };
    setDrag({ x: 0, y: 0 });
  };
  const onMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!drag) return;
    setDrag({
      x: clamp((event.clientX - start.current.x) / scale, STAGE.x - 40),
      y: clamp((event.clientY - start.current.y) / scale, STAGE.y - 40),
    });
  };
  const onUp = () => {
    if (!drag) return;
    if (drag.y > SEND_BACK) {
      const top = order[0];
      // It goes to the back from where it was let go, then eases home
      // underneath the others.
      setSettling({ index: top, x: drag.x, y: drag.y });
      setOrder([...order.slice(1), top]);
      // The next card starts tilted; it straightens once the pointer moves
      // over it.
      setHover(false);
      requestAnimationFrame(() => requestAnimationFrame(() => setSettling(null)));
    }
    setDrag(null);
  };

  return (
    <>
      {PERSONAS.map((persona, index) => {
        const place = order.indexOf(index);
        const top = place === 0;
        const dragging = top && drag !== null;
        const settle = settling?.index === index ? settling : null;
        const spot = PLACES[place];
        const offset = dragging ? drag : settle ?? { x: 0, y: 0 };
        // Straight while hovered or held; a slight lean follows a sideways drag.
        const tilt = dragging ? drag.x * 0.02 : top && hover ? 0 : spot.tilt;
        return (
          <div
            aria-hidden={!top}
            className="pointer-events-auto absolute rounded-[20px] select-none"
            key={persona.src}
            onPointerCancel={top ? onUp : undefined}
            onPointerDown={top ? onDown : undefined}
            onPointerEnter={top ? () => setHover(true) : undefined}
            onPointerLeave={top ? () => setHover(false) : undefined}
            onPointerMove={top ? onMove : undefined}
            onPointerUp={top ? onUp : undefined}
            style={{
              left: PLACES[0].cx - CARD.w / 2,
              top: PLACES[0].cy - CARD.h / 2,
              width: CARD.w,
              height: CARD.h,
              zIndex: 10 - place,
              transform: `translate(${spot.cx - PLACES[0].cx + offset.x}px, ${spot.cy - PLACES[0].cy + offset.y}px) rotate(${tilt}deg)`,
              transition: dragging || settle ? "none" : `transform 600ms ${EASE}`,
              touchAction: top ? "none" : undefined,
              // Corners clipped by a clip-path rather than overflow + radius,
              // and no forced GPU layer per card: together those left stale
              // strips of the card behind in Chrome as it moved and turned.
              clipPath: "inset(0 round 20px)",
              cursor: top ? (dragging ? "grabbing" : "grab") : undefined,
            }}
          >
            <img alt={top ? persona.name : ""} className="block size-full max-w-none" draggable={false} src={asset(`${persona.src}.webp`)} />
            {/* Face down under the pile: a plain gray sheet. */}
            <span
              className="pointer-events-none absolute inset-0"
              style={{ background: spot.shade, opacity: spot.hidden ? 1 : 0, transition: `opacity 600ms ${EASE}, background 600ms ${EASE}` }}
            />
          </div>
        );
      })}
    </>
  );
}

export default function PersonaStack() {
  return (
    <Scaled className="flex justify-center" h={H} w={W}>
      <div
        className="pointer-events-none absolute"
        style={{ left: -STAGE.x, top: -STAGE.y, width: W + 2 * STAGE.x, height: H + 2 * STAGE.y, willChange: "transform", isolation: "isolate" }}
      >
        <div className="absolute" style={{ left: STAGE.x, top: STAGE.y, width: W, height: H }}>
          <Pile />
        </div>
      </div>
    </Scaled>
  );
}
