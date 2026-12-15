import { useState } from "react";
import { asset, Scaled } from "./kit";

const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";

// "color palette" (1044 x 321): five two-colour pairings on the left and the
// picked one shown as two cards of the logotype on the right. Each pairing
// has its own white card: the picked one's appears (and the last one's fades)
// as that pairing steps 11px left, out from under the left logotype card.
// Nothing slides between rows, as in the Figma variants.
const PAIRS = [
  ["#5f1008", "#f9e2d5"],
  ["#9a0b0b", "#f5ddd4"],
  ["#49151b", "#f897c9"],
  ["#c73d3e", "#ecd5d8"],
  ["#49151b", "#c4d5fb"],
];
// The founder's pick, labelled on the cards.
const CHOSEN = 0;
const MOVE = `600ms ${EASE}`;

function Logotype({ color }: { color: string }) {
  const mask = `url(${asset("logotype.svg")}) center / contain no-repeat`;
  return (
    <span
      className="absolute top-1/2 left-1/2 block h-[76px] w-[213px] -translate-x-1/2 -translate-y-1/2"
      style={{ background: color, mask, WebkitMask: mask, transition: `background ${MOVE}` }}
    />
  );
}

export function ColorPalette() {
  const [picked, setPicked] = useState(0);
  // A pairing under the pointer steps left like the picked one, without its
  // white card.
  const [hovered, setHovered] = useState<number | null>(null);
  const [dark, light] = PAIRS[picked];
  const cards = [
    { bg: dark, ink: light, label: "#fff" },
    { bg: light, ink: dark, label: "#000" },
  ];
  return (
    <Scaled h={321} w={1044}>
      {PAIRS.map((pair, i) => {
        const on = i === picked;
        return (
          <button
            aria-label={`Colour pairing ${i + 1}`}
            aria-pressed={on}
            className="absolute flex gap-[7px] p-[10px]"
            key={pair.join()}
            onClick={() => setPicked(i)}
            onPointerEnter={() => setHovered(i)}
            onPointerLeave={() => setHovered(null)}
            style={{ left: 0, top: i * 65, width: 139, height: 61, translate: on || hovered === i ? "-11px 0" : "0 0", transition: `translate ${MOVE}` }}
            type="button"
          >
            {/* This pairing's white card, running on under the logotype card. */}
            <span
              className="absolute top-0 left-0 rounded-[10px] bg-white"
              style={{ width: 170, height: 61, boxShadow: "-4px 1px 19.3px rgb(0 0 0 / 0.19)", opacity: on ? 1 : 0, transition: `opacity ${MOVE}` }}
            />
            {pair.map((color) => (
              <span className="relative block h-[41px] w-[56px] rounded-[5px]" key={color} style={{ background: color }} />
            ))}
          </button>
        );
      })}
      {cards.map((card, i) => (
        <div
          className="absolute overflow-hidden rounded-[10px]"
          key={i}
          style={{ left: 139 + i * 457.5, top: 0, width: 447.5, height: 321, background: card.bg, transition: `background ${MOVE}` }}
        >
          <Logotype color={card.ink} />
          <p
            className="absolute bottom-[16px] left-0 w-full text-center text-[16px] opacity-50"
            style={{ fontFamily: "'Rethink Sans', sans-serif", color: card.label, opacity: picked === CHOSEN ? 0.5 : 0, transition: `opacity ${MOVE}` }}
          >
            chosen
          </p>
        </div>
      ))}
    </Scaled>
  );
}

// "switch" (73 x 42): dark or light mode for the high-fidelity screens.
export function ModeSwitch({ dark, onToggle }: { dark: boolean; onToggle: () => void }) {
  return (
    <button
      aria-label={dark ? "Show light mode" : "Show dark mode"}
      className="relative h-[42px] w-[73px] shrink-0 rounded-full"
      onClick={onToggle}
      style={{ background: dark ? "#2d0d11" : "#fff2eb", transition: `background 600ms ${EASE}` }}
      type="button"
    >
      <span
        className="absolute top-[4px] flex size-[34px] items-center justify-center rounded-full"
        style={{
          left: dark ? 4 : 35,
          background: dark ? "#5f1008" : "#f9e2d5",
          transition: `left 600ms ${EASE}, background 600ms ${EASE}`,
        }}
      >
        {dark ? (
          <svg fill="none" height="16" viewBox="0 0 24 24" width="16">
            <path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11Z" stroke="#f9e2d5" strokeLinejoin="round" strokeWidth="2" />
          </svg>
        ) : (
          <svg fill="none" height="18" viewBox="0 0 24 24" width="18">
            <circle cx="12" cy="12" r="4" stroke="#2d0d11" strokeWidth="2" />
            {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
              <path d="M12 2.5v2" key={a} stroke="#2d0d11" strokeLinecap="round" strokeWidth="2" transform={`rotate(${a} 12 12)`} />
            ))}
          </svg>
        )}
      </span>
    </button>
  );
}

// The high-fidelity screens (1051 x 403), dark or light.
export function HiFiScreens({ dark }: { dark: boolean }) {
  return (
    <Scaled h={410} w={1051}>
      {(["dark", "light"] as const).map((mode) => (
        <img
          alt={(mode === "dark") === dark ? `Reforma's screens in ${mode} mode` : ""}
          className="absolute block max-w-none"
          key={mode}
          src={asset(`hifi-${mode}.webp`)}
          style={{ left: -3.5, top: 0, width: 1058.5, height: 409.5, opacity: (mode === "dark") === dark ? 1 : 0, transition: `opacity 600ms ${EASE}` }}
        />
      ))}
    </Scaled>
  );
}
