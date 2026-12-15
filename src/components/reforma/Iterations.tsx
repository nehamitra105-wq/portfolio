import { useEffect, useRef, useState, type PointerEvent } from "react";
import { useScale } from "../nest/flow";
import { CommentCursor, NOTES, type CommentCursorHandle, type Note } from "./IterationComments";
import { asset, Scaled, useBoxScale } from "./kit";

// An iteration block ("home pages", "progress pages", "explore pages"): the
// version clicker beside the page's notes, then the versions side by side in
// a 1044-wide window, the next one peeking in at the right. Click a version
// on the clicker, or drag the screens (or click the peeking one), to move
// one version along.
type Page = "home" | "progress" | "explore";
const VERSIONS = ["v1", "v2", "final"] as const;
// Where each version sits on the track and how far the track moves to show
// it, from the Figma variants.
const TRACKS: Record<Page, { lefts: number[]; widths: number[]; shifts: number[] }> = {
  home: { lefts: [0, 874, 1747], widths: [845, 832, 833.5], shifts: [0, 874, 1747] },
  progress: { lefts: [0, 872, 1744], widths: [832, 832, 845], shifts: [0, 872, 1745] },
  explore: { lefts: [0, 872, 1744], widths: [832, 832, 845], shifts: [0, 872, 1745] },
};
const W = 1044;
const H = 558;
const SWIPE = 50; // px of drag that moves to the neighbouring version
// A comment shows while the pointer is within this box (screen px) of its spot.
const NOTE_ZONE = 120;
// A freshly picked version's comments wake once its screens have slid in.
const SETTLE_MS = 650;
// A comment stays up this long after the pointer leaves its spot.
const LINGER_MS = 500;
// Clicks move on a slow curve that eases in as well as out (close to Figma's
// "Slow"), so the 600ms reads as a glide instead of a snap.
const EASE = "cubic-bezier(0.45, 0, 0.15, 1)";

// "version clicker" (246 x 63): v1, v2 and final on a line; the current one
// is a big badge, the others small circles with their name above.
const NODES = [31.5, 122.5, 214.5];
function Clicker({ index, onPick }: { index: number; onPick: (i: number) => void }) {
  return (
    <div className="relative" style={{ width: 246, height: 63 }}>
      <span className="absolute left-0 h-px w-full bg-black" style={{ top: 31.5 }} />
      {VERSIONS.map((version, i) => {
        const on = i === index;
        return (
          <button
            aria-label={`Show ${version}`}
            aria-pressed={on}
            className="absolute flex items-center justify-center"
            key={version}
            onClick={() => onPick(i)}
            style={{ left: NODES[i] - 31.5, top: 0, width: 63, height: 63 }}
            type="button"
          >
            <span
              className="absolute top-[-1px] left-1/2 -translate-x-1/2 text-[12px] font-medium tracking-[0.02em] whitespace-nowrap text-[#767676]"
              style={{ fontFamily: "'Rethink Sans', sans-serif", opacity: on ? 0 : 1, transition: `opacity 600ms ${EASE}` }}
            >
              {version}
            </span>
            <span
              className="absolute rounded-full border border-black bg-white"
              style={{ width: 24, height: 24, top: 20, transform: `scale(${on ? 0 : 1})`, transition: `transform 600ms ${EASE}` }}
            />
            <img
              alt=""
              className="absolute block size-[63px] max-w-none"
              src={asset(`badge-${version}.png`)}
              style={{ transform: `scale(${on ? 1 : 0.3})`, opacity: on ? 1 : 0, transition: `transform 600ms ${EASE}, opacity 600ms ${EASE}` }}
            />
          </button>
        );
      })}
    </div>
  );
}

function Screens({ page, index, onPick }: { page: Page; index: number; onPick: (i: number) => void }) {
  const scale = useBoxScale();
  const track = TRACKS[page];
  const [drag, setDrag] = useState<number | null>(null);
  const start = useRef(0);
  const moved = useRef(false);
  const box = useRef<HTMLDivElement>(null);
  const cursor = useRef<CommentCursorHandle>(null);
  const [note, setNote] = useState<Note | null>(null);
  const noteRef = useRef<Note | null>(null);
  const last = useRef<{ x: number; y: number } | null>(null);
  const settling = useRef(false);
  const linger = useRef(0);
  const setOpen = (next: Note | null) => {
    window.clearTimeout(linger.current);
    linger.current = 0;
    if (next !== noteRef.current) {
      noteRef.current = next;
      setNote(next);
    }
  };
  // Closes the comment at once (leaving the screens, dragging, a new version).
  const close = () => setOpen(null);

  // The comment under a pointer at client x, y: the open one while the
  // pointer stays in its zone, otherwise the nearest spot of the version in
  // focus whose zone it's in.
  const pick = (x: number, y: number, dragging: boolean) => {
    let next: Note | null = null;
    const el = box.current;
    if (el && !dragging && !settling.current) {
      const r = el.getBoundingClientRect();
      const near = (n: Note) => {
        const dx = r.left + (n.x - track.shifts[index]) * scale - x;
        const dy = r.top + n.y * scale - y;
        return Math.abs(dx) <= NOTE_ZONE / 2 && Math.abs(dy) <= NOTE_ZONE / 2 ? Math.hypot(dx, dy) : Infinity;
      };
      const notes = NOTES[page][index];
      const open = noteRef.current;
      if (open && notes.includes(open) && near(open) < Infinity) next = open;
      else {
        let best = Infinity;
        for (const n of notes) {
          const d = near(n);
          if (d < best) [best, next] = [d, n];
        }
      }
    }
    if (next) setOpen(next);
    else if (dragging || settling.current) close();
    // Off its spot, an open comment lingers a moment before it goes; moving
    // onto another spot meanwhile turns it into that one.
    // (Counted from leaving the spot, not restarted by every move.)
    else if (noteRef.current && !linger.current) {
      linger.current = window.setTimeout(close, LINGER_MS);
    }
  };
  useEffect(() => () => window.clearTimeout(linger.current), []);

  // Changing version closes any comment; the new version's spots wake once
  // its screens have arrived.
  useEffect(() => {
    settling.current = true;
    close();
    const timer = window.setTimeout(() => {
      settling.current = false;
      if (last.current) pick(last.current.x, last.current.y, false);
    }, SETTLE_MS);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

  // The page can scroll under a still pointer.
  useEffect(() => {
    const onScroll = () => {
      if (!last.current) return;
      const el = box.current;
      const r = el?.getBoundingClientRect();
      const { x, y } = last.current;
      if (!r || x < r.left || x > r.right || y < r.top || y > r.bottom) {
        last.current = null;
        cursor.current?.show(false);
        close();
      } else pick(x, y, false);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  });

  const trackPointer = (event: PointerEvent<HTMLDivElement>, dragging: boolean) => {
    // Comments are a hover thing: touches just swipe.
    if (event.pointerType === "touch") return;
    last.current = { x: event.clientX, y: event.clientY };
    cursor.current?.move(event.clientX, event.clientY);
    cursor.current?.show(true);
    pick(event.clientX, event.clientY, dragging);
  };
  const onEnter = (event: PointerEvent<HTMLDivElement>) => trackPointer(event, false);
  const onLeave = () => {
    if (drag !== null) return;
    last.current = null;
    cursor.current?.show(false);
    close();
  };

  const onDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    start.current = event.clientX;
    moved.current = false;
    setDrag(0);
  };
  const onMove = (event: PointerEvent<HTMLDivElement>) => {
    trackPointer(event, drag !== null && moved.current);
    if (drag === null) return;
    let dx = (event.clientX - start.current) / scale;
    if (Math.abs(dx) > 4) moved.current = true;
    // Past the first or last version the track only gives a little.
    if ((index === 0 && dx > 0) || (index === VERSIONS.length - 1 && dx < 0)) dx *= 0.3;
    setDrag(dx);
  };
  const onUp = (event: PointerEvent<HTMLDivElement>) => {
    if (drag === null) return;
    const dx = drag;
    setDrag(null);
    // Let go outside the screens: the arrow goes with the pointer.
    const r = box.current?.getBoundingClientRect();
    if (r && (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom)) {
      last.current = null;
      cursor.current?.show(false);
      close();
    } else pick(event.clientX, event.clientY, false);
    if (!moved.current) {
      // A click on the version peeking in at the right shows it.
      const box = event.currentTarget.getBoundingClientRect();
      const x = (event.clientX - box.left) / scale;
      if (x > track.widths[index] && index < VERSIONS.length - 1) onPick(index + 1);
      return;
    }
    // Only ever one version along, however far it was dragged.
    if (dx < -SWIPE && index < VERSIONS.length - 1) onPick(index + 1);
    else if (dx > SWIPE && index > 0) onPick(index - 1);
  };

  return (
    <div
      className="absolute inset-0 select-none"
      data-cursor="hidden"
      onPointerCancel={onUp}
      onPointerDown={onDown}
      onPointerEnter={onEnter}
      onPointerLeave={onLeave}
      onPointerMove={onMove}
      onPointerUp={onUp}
      ref={box}
      style={{ touchAction: "pan-y" }}
    >
      <CommentCursor note={note} ref={cursor} />
      <div
        className="absolute top-0 left-0 h-full"
        style={{
          transform: `translateX(${-track.shifts[index] + (drag ?? 0)}px)`,
          transition: drag === null ? `transform 600ms ${EASE}` : "none",
        }}
      >
        {VERSIONS.map((version, i) => (
          <img
            alt={i === index ? `${page} page, ${version}` : ""}
            className="pointer-events-none absolute top-0 block max-w-none"
            draggable={false}
            key={version}
            src={asset(`iter-${page}-${version}.webp`)}
            style={{ left: track.lefts[i], width: track.widths[i], height: H }}
          />
        ))}
      </div>
    </div>
  );
}

export default function Iterations({ page, title, body }: { page: Page; title: string; body: string }) {
  const scale = useScale();
  const [index, setIndex] = useState(0);
  return (
    <div className="flex w-full flex-col">
      <div className="flex items-start" style={{ columnGap: 64 * scale }}>
        <div className="shrink-0" style={{ width: 246 * Math.max(scale, 0.8), height: 68 * Math.max(scale, 0.8) }}>
          <div className="origin-top-left" style={{ transform: `scale(${Math.max(scale, 0.8)})`, marginTop: 5 }}>
            <Clicker index={index} onPick={setIndex} />
          </div>
        </div>
        <div className="nm flex min-w-0 flex-1 flex-col text-black" style={{ maxWidth: 734 }}>
          <p className="type-subtitle whitespace-pre">{title}</p>
          <p className="mt-[10px] type-body">{body}</p>
        </div>
      </div>
      <Scaled clip h={H} style={{ marginTop: 80 * scale }} w={W}>
        <Screens index={index} onPick={setIndex} page={page} />
      </Scaled>
    </div>
  );
}
