import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

// The sections the "nest nav" items scroll to, by the id of their element on
// the page. Concept jumps to the visual direction block, as in the prototype.
export const NEST_SECTIONS = [
  { label: "Overview", id: "nest-overview" },
  { label: "Challenge", id: "nest-challenge" },
  { label: "Concept", id: "nest-concept" },
  { label: "Design", id: "nest-design" },
  { label: "System", id: "nest-system" },
  { label: "Final Product", id: "nest-final" },
];

const SCROLL_OFFSET = 42; // section lands level with the "Home" link
const ease = "1.25s cubic-bezier(0.22, 1, 0.36, 1)";

// "nav" (162 x 412): the Home link and the "nest nav" panel. It sticks while
// the case study scrolls, highlights the section in view and scrolls to a
// section on click. Its text never shrinks, so it keeps Figma's 162px.
export default function NestNav() {
  const navigate = useNavigate();
  const [active, setActive] = useState(0);

  useEffect(() => {
    const update = () => {
      const line = window.innerHeight * 0.35;
      let index = 0;
      NEST_SECTIONS.forEach((section, i) => {
        const el = document.getElementById(section.id);
        if (el && el.getBoundingClientRect().top <= line) index = i;
      });
      setActive(index);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  const scrollTo = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - SCROLL_OFFSET, behavior: "smooth" });
  };

  return (
    <nav aria-label="Case study sections" className="sticky top-0 h-[412px] w-[162px]">
      <button className="absolute top-[35px] left-0 flex items-center gap-[13.5px]" onClick={() => navigate("/")} type="button">
        <span className="flex rotate-180 items-center justify-center">
          <span className="relative h-0 w-[15.375px]">
            <span className="absolute inset-[-8.28px_-7.32%]">
              <img alt="" className="block size-full max-w-none" src="/assets/shared/back-arrow.svg" />
            </span>
          </span>
        </span>
        <span className="nm h-[28px] w-[64px] text-left type-subtitle text-black">Home</span>
      </button>

      {/* The panel: 24px in from every side, rows 45px apart; the selected
          row's text moves right to make room for its dot. */}
      <div className="absolute top-[83px] left-0 flex w-[162px] flex-col gap-[20px] rounded-[20px] bg-[#ececec] p-[24px]">
        {NEST_SECTIONS.map((section, i) => {
          const selected = i === active;
          return (
            <button
              aria-current={selected ? "true" : undefined}
              className="group relative h-[25px] w-full text-left"
              key={section.label}
              onClick={() => scrollTo(section.id)}
              type="button"
            >
              <span
                className="absolute top-1/2 left-0 size-[6px] -translate-y-1/2 rounded-full bg-black"
                style={{ opacity: selected ? 1 : 0, transition: `opacity ${ease}` }}
              />
              {/* Idle items are 50% black and go full black on hover. */}
              <span
                className={`nm absolute top-1/2 -translate-y-1/2 type-body whitespace-nowrap text-black ${
                  selected ? "opacity-100" : "opacity-50 group-hover:opacity-100"
                }`}
                style={{ left: selected ? 19 : 0, transition: `left ${ease}, opacity 300ms ease-out` }}
              >
                {section.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
