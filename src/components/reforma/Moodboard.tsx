import { useRef, useState, type PointerEvent } from "react";
import { asset, Scaled, useBoxScale } from "./kit";

// "moodboard" (1046 x 546): the shared moodboard's images on a dotted board.
// Each image lifts a little when hovered and can be picked up and dropped
// anywhere on the board, landing on top of the others.
const W = 1046;
const H = 546;
// Figma's images, bottom to top: [name, x, y, w, h].
const IMAGES: [number, number, number, number, number][] = [
  [18, 42, 48, 186, 136],
  [26, 51, 242, 152, 147],
  [20, 176, 302, 254, 198],
  [22, 712, 263, 206, 204],
  [24, 632, 104, 137, 206],
  [23, 218, 124, 152, 182],
  [28, 499, 71, 143, 197],
  [21, 827, 71, 175, 245],
  [25, 338, 46, 175, 135],
  [27, 411, 236, 139, 139],
  [19, 513, 340, 221, 147],
];
const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";

function Board() {
  const scale = useBoxScale();
  const [spots, setSpots] = useState(() => IMAGES.map(([, x, y], i) => ({ x, y, z: i })));
  const [hover, setHover] = useState<number | null>(null);
  const [held, setHeld] = useState<number | null>(null);
  const grab = useRef({ x: 0, y: 0, left: 0, top: 0 });
  const topZ = useRef(IMAGES.length);

  const onDown = (i: number) => (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    grab.current = { x: event.clientX, y: event.clientY, left: spots[i].x, top: spots[i].y };
    const z = ++topZ.current;
    setSpots((all) => all.map((s, j) => (j === i ? { ...s, z } : s)));
    setHeld(i);
  };
  const onMove = (i: number) => (event: PointerEvent<HTMLDivElement>) => {
    if (held !== i) return;
    const [, , , w, h] = IMAGES[i];
    const x = Math.min(W - w, Math.max(0, grab.current.left + (event.clientX - grab.current.x) / scale));
    const y = Math.min(H - h, Math.max(0, grab.current.top + (event.clientY - grab.current.y) / scale));
    setSpots((all) => all.map((s, j) => (j === i ? { ...s, x, y } : s)));
  };
  const onUp = () => setHeld(null);

  return (
    <div
      className="absolute inset-0 overflow-hidden rounded-[20px] bg-[#fafafa]"
      style={{
        backgroundImage: "radial-gradient(circle, #efefef 3px, transparent 3.5px)",
        backgroundSize: "45.62px 46px",
        backgroundPosition: "40px 40px",
      }}
    >
      {IMAGES.map(([name, , , w, h], i) => {
        const spot = spots[i];
        const lifted = held === i || hover === i;
        return (
          <div
            className="absolute select-none"
            key={name}
            onPointerCancel={onUp}
            onPointerDown={onDown(i)}
            onPointerEnter={() => setHover(i)}
            onPointerLeave={() => setHover(null)}
            onPointerMove={onMove(i)}
            onPointerUp={onUp}
            style={{
              left: spot.x,
              top: spot.y,
              width: w,
              height: h,
              zIndex: spot.z,
              touchAction: "none",
              cursor: held === i ? "grabbing" : "grab",
            }}
          >
            <img
              alt=""
              className="block size-full max-w-none"
              draggable={false}
              src={asset(`mood-${name}.webp`)}
              style={{
                transform: `translateY(${lifted ? -8 : 0}px) scale(${held === i ? 1.03 : 1})`,
                boxShadow: lifted ? "0 14px 28px rgb(0 0 0 / 0.16)" : "0 0 0 rgb(0 0 0 / 0)",
                transition: `transform 600ms ${EASE}, box-shadow 600ms ${EASE}`,
              }}
            />
          </div>
        );
      })}
    </div>
  );
}

export default function Moodboard() {
  return (
    <Scaled h={H} w={W}>
      <Board />
    </Scaled>
  );
}
