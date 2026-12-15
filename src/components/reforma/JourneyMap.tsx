import { useLayoutEffect, useRef, useState } from "react";
import { useScale } from "../nest/flow";
import { asset, Scaled } from "./kit";

// "journey map" (1044 wide): the three phases, the experience line with a dot
// per step, and the selected step's actions, thoughts and needs. Clicking a
// dot selects its step; the selected dot wears that step's face.
type Mood = "neutral" | "happy" | "sad";
type Persona = "Lacy" | "Cassidy" | "Dara";
const STEPS: { x: number; y: number; mood: Mood; actions: string; thoughts: string; persona: Persona; needs: [string, string] }[] = [
  {
    x: 75,
    y: 187,
    mood: "neutral",
    actions: "User hears about Reforma online from an influencer and receives a referral code for a discount.",
    thoughts: "She’s curious and interested to try the app out. She wants to learn more about how she can improve her form.",
    persona: "Lacy",
    needs: ["Class form score", "Exercise form score"],
  },
  {
    x: 202,
    y: 169.5,
    mood: "neutral",
    actions: "She manually adds the referral code into the website, which suggests to her to download the app.",
    thoughts: "She’s happy that the code gives her a discount after the free trial, now she’s curious about how the app works.",
    persona: "Cassidy",
    needs: ["Explore classes", "Progress statistics"],
  },
  {
    x: 329,
    y: 110,
    mood: "happy",
    actions: "She fills out a short survey about her workout frequency, and goals, then she creates a profile.",
    thoughts: "She likes how the app helps her keep track of what she wants to learn and achieve through goals she can set.",
    persona: "Dara",
    needs: ["Setting goals", "Overall form score"],
  },
  {
    x: 457,
    y: 83.5,
    mood: "happy",
    actions: "She uses explore to find a class with workouts she wants to learn. She books a class online through an app.",
    thoughts: "She finds the process of finding and booking a class easy, and she likes how she can filter to explore more.",
    persona: "Cassidy",
    needs: ["Explore classes", "Fun classes nearby"],
  },
  {
    x: 584.5,
    y: 229,
    mood: "sad",
    actions: "During the class, Reforma shows that the workout is in progress and the time that has elapsed.",
    thoughts: "She’s trying to following the instructor, but they haven’t corrected her form so she doesn’t know how she’s doing.",
    persona: "Lacy",
    needs: ["Class form score", "Exercise form score"],
  },
  {
    x: 712,
    y: 189.5,
    mood: "neutral",
    actions: "She finishes the workout and gets a notification that a workout summary will be ready shortly.",
    thoughts: "She thought she did okay in class, but she’s eager to see how she did and learn how the app reviews her form.",
    persona: "Lacy",
    needs: ["Class form score", "Weakest exercises"],
  },
  {
    x: 841.5,
    y: 163.5,
    mood: "neutral",
    actions: "Once the summary is ready, she views her form score, feedback, and statistics about her last workout.",
    thoughts: "Her form score told her that she didn’t do as well as she thought, but this made her more eager to improve.",
    persona: "Dara",
    needs: ["Class form score", "Progress statistics"],
  },
  {
    x: 968.5,
    y: 116,
    mood: "happy",
    actions: "She uses the instructional videos for the weakest excercises to correct her form with the given feedback.",
    thoughts: "She appreciates how easy it is to track her progress and work on her weakest exercises so she can improve.",
    persona: "Lacy",
    needs: ["Progress statistics", "Exercise feedback"],
  },
];
// The chart (Figma's "Frame 1597881013"), in its own coordinates: the steps'
// y values above are from the top of the whole map, which starts 47 higher.
const CHART = { top: 47, h: 287, base: 308.5, grid: 191 };
// Clicks move on a slow curve that eases in as well as out (close to Figma's
// "Slow"), so the 600ms reads as a glide instead of a snap.
const EASE = "cubic-bezier(0.45, 0, 0.15, 1)";
const rethink = { fontFamily: "'Rethink Sans', sans-serif" };

// The faces from the Figma file (36 x 36): a 2px outline with eyes and mouth.
function Face({ mood }: { mood: Mood }) {
  return (
    <svg fill="none" height="36" viewBox="0 0 36 36" width="36">
      <circle cx="18" cy="18" fill="#fff" r="16.5" stroke="#000" strokeWidth="2" />
      {mood === "neutral" ? (
        <>
          <circle cx="12.5" cy="13.4" fill="#000" r="1.2" />
          <circle cx="23.5" cy="13.4" fill="#000" r="1.2" />
          <path d="M12.5 23.5H23.5" stroke="#000" strokeLinecap="round" strokeWidth="2" />
        </>
      ) : (
        <>
          <circle cx="12" cy="13.5" fill="#000" r="1.5" />
          <circle cx="24" cy="13.5" fill="#000" r="1.5" />
          {mood === "happy" ? (
            <path d="M9.5 20.6C10.8 25.2 15.9 28 20.6 26.7C23.4 25.7 25.7 23.4 26.5 20.6" stroke="#000" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
          ) : (
            <path d="M10.2 26.6C11.4 22.7 16 20.3 20.6 21.4C21.9 21.7 23.1 22.4 24.1 23.3C25.1 24.2 25.9 25.3 26.4 26.6" stroke="#000" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
          )}
        </>
      )}
    </svg>
  );
}

function Chart({ selected, onSelect }: { selected: number; onSelect: (i: number) => void }) {
  const [hovered, setHovered] = useState<number | null>(null);
  const line = STEPS.map((s, i) => `${i ? "L" : "M"}${s.x} ${s.y - CHART.top}`).join(" ");
  return (
    <div className="relative" style={{ width: 1044, height: CHART.h }}>
      <svg className="absolute inset-0 overflow-visible" fill="none" height={CHART.h} width={1044}>
        <line stroke="#000" strokeOpacity="0.2" x1="0" x2="1044" y1={CHART.grid - CHART.top} y2={CHART.grid - CHART.top} />
        <line stroke="#000" x1="0" x2="1044" y1={CHART.base - CHART.top} y2={CHART.base - CHART.top} />
        {STEPS.map((s, i) => (
          <line
            key={s.x}
            stroke="#000"
            strokeDasharray={i === selected ? undefined : "3 3"}
            strokeOpacity={i === selected ? 1 : 0.5}
            strokeWidth={i === selected ? 2 : 1}
            style={{ transition: `stroke-opacity 600ms ${EASE}` }}
            x1={s.x}
            x2={s.x}
            // From the dot's centre, under the white dot or face, so the line
            // always meets it however big it is mid-animation.
            y1={s.y - CHART.top}
            y2={CHART.base - CHART.top}
          />
        ))}
        <path d={line} stroke="#000" strokeWidth="1" />
      </svg>
      {STEPS.map((s, i) => {
        const on = i === selected;
        const hover = hovered === i && !on;
        return (
          <button
            aria-label={`Step ${i + 1}`}
            aria-pressed={on}
            className="absolute"
            key={s.x}
            onClick={() => onSelect(i)}
            onPointerEnter={() => setHovered(i)}
            onPointerLeave={() => setHovered(null)}
            // The dot and the line under it, down to the baseline, all count.
            style={{ left: s.x - 22, top: s.y - CHART.top - 22, width: 44, height: CHART.base - s.y + 22 }}
            type="button"
          >
            {/* The plain dot: grows a little on hover, without a face. */}
            <span
              className="absolute top-[22px] left-[22px] rounded-full border border-black bg-white"
              style={{
                width: 14,
                height: 14,
                transform: `translate(-50%, -50%) scale(${on ? 0 : hover ? 1.45 : 1})`,
                transition: `transform 600ms ${EASE}`,
              }}
            />
            {/* The face grows out of the dot's centre. */}
            <span
              className="absolute top-[22px] left-[22px] flex"
              style={{
                transform: `translate(-50%, -50%) scale(${on ? 1 : 0})`,
                transformOrigin: "50% 50%",
                transition: `transform 600ms ${EASE}`,
              }}
            >
              <Face mood={s.mood} />
            </span>
          </button>
        );
      })}
    </div>
  );
}

// "needs" card: the persona's picture always sits 20px in from the card's
// top, bottom and left edges, so it fills the card's height whatever the row's
// height is (set by the longest actions or thoughts); the words sit beside it
// and never wrap, so they can't make the card taller themselves.
function Needs({ persona, needs, selected }: { persona: Persona; needs: [string, string]; selected: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState(89);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => setSize(Math.max(0, el.offsetHeight - 40));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <div
      className="relative flex min-h-[129px] flex-col justify-center rounded-[87px] border border-black bg-white py-[19px] pr-[19px]"
      ref={ref}
      style={{ paddingLeft: 19 + size + 20 }}
    >
      <img
        alt=""
        className="journey-swap absolute top-[19px] left-[19px] block rounded-full object-cover"
        key={persona}
        src={asset(`avatar-${persona.toLowerCase()}.webp`)}
        style={{ width: size, height: size }}
      />
      <div className="journey-swap flex flex-col gap-[8px] text-[16px] tracking-[0.02em] whitespace-nowrap" key={selected}>
        <p className="font-bold">{persona} needs...</p>
        {needs.map((need) => (
          <p className="font-medium" key={need}>
            → {need}
          </p>
        ))}
      </div>
    </div>
  );
}

export default function JourneyMap() {
  const scale = useScale();
  const [selected, setSelected] = useState(0);
  const step = STEPS[selected];
  const gap = 20 * scale;
  const card = "rounded-[10px] border border-black";
  return (
    <div className="flex w-full flex-col text-black" style={rethink}>
      {/* The phases: Discovery and Onboarding over two steps each, App
          Navigation over the rest. */}
      <div className="grid" style={{ gridTemplateColumns: "253fr 253fr 498fr", columnGap: gap }}>
        {["Discovery", "Onboarding", "App Navigation"].map((phase) => (
          <p className={`${card} flex h-[41px] items-center justify-center bg-white text-[16px] font-bold tracking-[0.02em]`} key={phase}>
            {phase}
          </p>
        ))}
      </div>
      <Scaled h={CHART.h} style={{ marginTop: 6 * scale }} w={1044}>
        <Chart onSelect={setSelected} selected={selected} />
      </Scaled>
      {/* Three across while each card has room, stacked when it doesn't. */}
      <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap, marginTop: 6 * scale }}>
        {[
          ["ACTIONS", step.actions],
          ["THOUGHTS", step.thoughts],
        ].map(([label, text]) => (
          <div className={`${card} flex flex-col gap-[10px] p-[20px]`} key={label}>
            <p className="text-[12px] font-medium tracking-[0.02em]">{label}</p>
            {/* A new step's words slide in from the left. */}
            <p className="journey-swap text-[16px] font-medium tracking-[0.02em]" key={selected}>
              {text}
            </p>
          </div>
        ))}
        <Needs persona={step.persona} needs={step.needs} selected={selected} />
      </div>
    </div>
  );
}
