import { useEffect, useRef } from "react";
import { asset, Scaled } from "./kit";

// "sitemap" (1046 x 588): the student sitemap on the dark plum card. Hovering
// zooms in on it, and where the cursor is on the card picks which part shows,
// as on the old site: the top-left corner of the card shows the sitemap's
// top-left corner, the bottom-right its bottom-right, so every part of it can
// be reached. The sitemap is a vector, drawn at its zoomed size (not
// stretched), so it stays sharp.
const W = 1046;
const H = 588;
const MAP = { x: 187, y: 9, w: 672, h: 569 };
const ZOOM = 2.2;
const PAD = 24; // room kept round the sitemap's edges when it's zoomed in
const FOLLOW = 0.1; // per-frame easing toward the target

export default function Sitemap() {
  const card = useRef<HTMLDivElement>(null);
  const map = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const el = card.current;
    const img = map.current;
    if (!el || !img) return;
    // Pointer position over the card, -0.5..0.5 from its centre.
    const target = { zoom: 1, x: 0, y: 0 };
    const now = { zoom: 1, x: 0, y: 0 };
    let frame = 0;
    const draw = () => {
      now.zoom += (target.zoom - now.zoom) * FOLLOW;
      now.x += (target.x - now.x) * FOLLOW;
      now.y += (target.y - now.y) * FOLLOW;
      const w = MAP.w * now.zoom;
      const h = MAP.h * now.zoom;
      // The cursor's place across the card is the map's place in the card:
      // at the left edge the map's left edge shows, at the right its right.
      // At rest (centred, zoom 1) this is the map's own spot in the card.
      const left = PAD + (W - 2 * PAD - w) * (now.x + 0.5);
      const top = PAD + (H - 2 * PAD - h) * (now.y + 0.5);
      img.style.width = `${w}px`;
      img.style.height = `${h}px`;
      img.style.transform = `translate(${left}px, ${top}px)`;
      const settled =
        Math.abs(target.zoom - now.zoom) < 0.001 && Math.abs(target.x - now.x) < 0.0005 && Math.abs(target.y - now.y) < 0.0005;
      frame = settled ? 0 : requestAnimationFrame(draw);
    };
    const kick = () => {
      if (!frame) frame = requestAnimationFrame(draw);
    };
    const move = (event: PointerEvent) => {
      const box = el.getBoundingClientRect();
      // The outer tenth of the card on each side already counts as the edge,
      // so the sitemap's edges come into view without hugging the border.
      const along = (t: number) => Math.min(1, Math.max(0, (t - 0.1) / 0.8)) - 0.5;
      target.x = along((event.clientX - box.left) / box.width);
      target.y = along((event.clientY - box.top) / box.height);
      target.zoom = ZOOM;
      kick();
    };
    const leave = () => {
      target.zoom = 1;
      target.x = 0;
      target.y = 0;
      kick();
    };
    el.addEventListener("pointerenter", move);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    draw();
    return () => {
      cancelAnimationFrame(frame);
      el.removeEventListener("pointerenter", move);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
    };
  }, []);

  return (
    <Scaled h={H} w={W}>
      <div className="absolute inset-0 overflow-hidden rounded-[20px] bg-[#2D0D11]" ref={card}>
        <img
          alt="Reforma's sitemap"
          className="absolute top-0 left-0 block max-w-none select-none"
          draggable={false}
          ref={map}
          src={asset("sitemap.svg")}
          style={{ width: MAP.w, height: MAP.h, transform: `translate(${MAP.x}px, ${MAP.y}px)` }}
        />
      </div>
    </Scaled>
  );
}
