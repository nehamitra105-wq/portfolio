import { forwardRef, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";

// "iteration cursor" (2539:34603) and "iteration comments" (2539:34604): over
// the iteration screens the site's circle turns into an arrow. Near a spot
// where someone left feedback, the arrow takes that person's colour and their
// comment opens beside it, the way cursor chat does in Figma. Only the
// version in focus has live spots, and only one comment shows at a time.

export type Who = "me" | "founder" | "dev";
type Bubble = { who: Who; x: number; y: number; text: string };
export type Note = {
  // The spot, in the carousel track's coordinates (Figma's "container").
  x: number;
  y: number;
  // Bubbles beside the arrow (its tip is 0, 0), from Figma's comment frames.
  bubbles: Bubble[];
  // More arrows in the thread (someone answering), beside the main one.
  cursors?: { who: Who; x: number; y: number }[];
};

const STYLE: Record<Who, { fill: string; text: string; name: string }> = {
  me: { fill: "#f9e2d5", text: "#000", name: "Neha" },
  founder: { fill: "#5f1008", text: "#fff", name: "Founder" },
  dev: { fill: "#2d0d11", text: "#fff", name: "Developer" },
};
// The arrow from "iteration cursor", its corners rounded as in Figma.
const ARROW =
  "M0.0824842 3.68756L5.49509 26.9924C6.12387 29.6998 9.77807 30.1703 11.0722 27.7107L14.3543 21.4728C14.76 20.7018 15.4809 20.1452 16.3295 19.9478L24.2194 18.1123C26.8529 17.4997 27.3957 13.9896 25.0703 12.6102L4.53528 0.428696C2.26359 -0.918884 -0.515063 1.11472 0.0824842 3.68756Z";
const BUBBLE_AT = { x: 24, y: 32 };
const one = (who: Who, x: number, y: number, text: string): Note => ({ x, y, bubbles: [{ who, ...BUBBLE_AT, text }] });

// Each version's spots: [v1, v2, final].
export const NOTES: Record<"home" | "progress" | "explore", Note[][]> = {
  home: [
    [
      one("me", 222, 169, "Should this be one continuous scroll or separate cards?"),
      one("founder", 410, 332, "The user will probably know to click the card, the button isn’t necessary."),
      one("founder", 146, 205, "The form score is more of a number than a percentage"),
      one("dev", 427, 450, "This nav bar is for one main CTA, we should use a more conventional one."),
      one("dev", 637, 228, "A description might not be necessary here"),
    ],
    [
      one("dev", 1306, 341, "There should be labels in case the user can’t understand icons"),
      one("founder", 1238, 205, "I like the look of this form score!"),
    ],
    [
      one("me", 1931, 361, "Form score should be on the same side for consistency"),
      one("me", 2395, 158, "More statistics outside of the brief class summary"),
      one("founder", 1856, 216, "Maybe users can look at the progress of their goals here too"),
    ],
  ],
  progress: [
    [
      one("founder", 202, 219, "The user will probably know to click the card, the button isn’t necessary."),
      one("founder", 657, 164, "We should have a seperate page for exercise instructions and feedback"),
      one("me", 441, 388, "Same card system here to be consistent across screens"),
    ],
    [
      {
        x: 1076,
        y: 221,
        bubbles: [
          { who: "dev", x: 24, y: 32, text: "What if we had a graphic showing the form score progress over time?" },
          { who: "me", x: 24, y: 137, text: "Do we have the math for that? It might be too technical for the user" },
        ],
      },
      // Its own comment, pointing at the progress graph below.
      one("me", 1037, 391, "This shows progress overtime, users can adjust the time range"),
      one("dev", 1577, 378, "The user should be able to adjust what stats they see here"),
      one("founder", 1593, 196, "Maybe minimizing/expanding to see the numbers overtime is easier?"),
    ],
    [one("me", 2489, 118, "A visual of exercise can go here in post in case names aren’t enough")],
  ],
  explore: [
    [
      one("me", 457, 165, "This could be a tab that pulls down to reveal a map with studios nearby"),
      one("dev", 497, 353, "This should be more of a brief, the card has too much information"),
    ],
    [
      one("me", 1247, 180, "Similar filters to ClassPass and Mindbody"),
      one("dev", 1462, 368, "Good to show what it looks like if a search doesn’t have results"),
      one("founder", 1224, 370, "This should be an abstract, users can book after viewing the details"),
    ],
    [
      one("me", 1822, 135, "Search bar and filters can be on top so the map filters accordingly"),
      one("dev", 2432, 447, "The nav bar can be replaced by selecting a time to book the class"),
      one("me", 2230, 356, "When the user finds a class, the class card pops up to reveal details."),
      one("me", 2430, 198, "Abstract details are structured the same way as other cards"),
    ],
  ],
};

const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
// The site's circle shrinks into this point of the arrow (its body, just
// below and right of the tip) while the arrow grows out of it, so one turns
// into the other. CustomCursor uses the same point.
export const ARROW_CORE = { x: 10, y: 12 };
// Each bubble in a thread opens this long after the one before it.
const THREAD_STEP_MS = 320;

function Arrow({ fill, style }: { fill: string; style?: CSSProperties }) {
  return (
    <svg className="absolute top-0 left-0 overflow-visible" fill="none" height="30" style={style} viewBox="0 0 27 30" width="27">
      <path d={ARROW} fill={fill} style={{ transition: `fill 600ms ${EASE}` }} />
    </svg>
  );
}

// A bubble grows out of the arrow's tip, then its words fade in. Given
// another comment while it's up, it turns into that one: its colour, size and
// place ease over and the new words fade in.
const MORPH = `600ms ${EASE}`;
function ChatBubble({ bubble, delay }: { bubble: Bubble; delay: number }) {
  const style = STYLE[bubble.who];
  const words = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<number>();
  useLayoutEffect(() => {
    const el = words.current;
    if (!el) return;
    const measure = () => setHeight(el.offsetHeight);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [bubble.text]);
  return (
    <div
      className="nm cursor-chat-open absolute w-[286px] overflow-hidden rounded-[10px_20px_20px_20px] type-body"
      style={{
        left: bubble.x,
        top: bubble.y,
        height,
        background: style.fill,
        color: style.text,
        animationDelay: `${delay}ms`,
        transition: `left ${MORPH}, top ${MORPH}, height ${MORPH}, background-color ${MORPH}, color ${MORPH}`,
      }}
    >
      <div className="flex flex-col gap-[10px] p-[14px]" key={bubble.text} ref={words}>
        <p className="cursor-chat-words w-[258px]" style={{ animationDelay: `${delay + 120}ms` }}>
          {bubble.text}
        </p>
        <p className="cursor-chat-words opacity-50" style={{ animationDelay: `${delay + 120}ms` }}>
          {style.name}
        </p>
      </div>
    </div>
  );
}

export type CommentCursorHandle = {
  move: (x: number, y: number) => void;
  show: (on: boolean) => void;
};

// The arrow (and the open comment), drawn over everything at the pointer.
export const CommentCursor = forwardRef<CommentCursorHandle, { note: Note | null }>(function CommentCursor({ note }, handle) {
  const ref = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(false);
  useImperativeHandle(handle, () => ({
    move: (x, y) => {
      if (ref.current) ref.current.style.transform = `translate(${x}px, ${y}px)`;
    },
    show: setOn,
  }));
  const lead = note ? note.bubbles[0].who : null;
  // The comment on screen: kept while it fades out, so it can fade, and so a
  // new one picked meanwhile morphs from it. Only one opened from nothing
  // (a new "gen") grows out of the arrow afresh.
  const [shown, setShown] = useState<Note | null>(note);
  const [gen, setGen] = useState(0);
  const live = useRef(note !== null);
  useEffect(() => {
    if (note) {
      if (!live.current) setGen((g) => g + 1);
      live.current = true;
      setShown(note);
      return;
    }
    const timer = window.setTimeout(() => {
      live.current = false;
      setShown(null);
    }, 600);
    return () => window.clearTimeout(timer);
  }, [note]);
  return createPortal(
    <div aria-hidden className="pointer-events-none fixed top-0 left-0 z-[1001]" ref={ref}>
      {/* Bubbles keyed by place, so going from one comment to the next
          morphs them; a thread's extra bubble opens after the first. */}
      <div key={gen} style={{ opacity: on && note ? 1 : 0, transition: `opacity 600ms ${EASE}` }}>
        {shown?.bubbles.map((bubble, i) => <ChatBubble bubble={bubble} delay={i * THREAD_STEP_MS} key={i} />)}
        {shown?.cursors?.map((cursor, i) => (
          <div className="cursor-chat-open absolute" key={i} style={{ left: cursor.x, top: cursor.y, animationDelay: `${(shown.bubbles.length - 1) * THREAD_STEP_MS}ms` }}>
            <Arrow fill={STYLE[cursor.who].fill} />
          </div>
        ))}
      </div>
      {/* Grows out of the point the site's circle shrinks into. */}
      <div
        className="absolute top-0 left-0"
        style={{
          transformOrigin: `${ARROW_CORE.x}px ${ARROW_CORE.y}px`,
          transform: `scale(${on ? 1 : 0.2})`,
          opacity: on ? 1 : 0,
          transition: `transform 600ms ${EASE}, opacity 300ms ${EASE}`,
        }}
      >
        <Arrow fill={lead ? STYLE[lead].fill : "#000"} />
      </div>
    </div>,
    document.body,
  );
});
