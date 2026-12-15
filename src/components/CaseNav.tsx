import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { stopSmoothScroll } from "../site/smoothWheel";

export type CaseSection = { label: string; id: string };

const SCROLL_OFFSET = 42; // section lands level with the "Home" link
const ease = "1.25s cubic-bezier(0.22, 1, 0.36, 1)";

// A case study's "nav" (162 wide): the Home link and its sections, with no
// panel behind them. It sticks while the case study scrolls, marks the
// section in view with a dot and scrolls to a section on click. Its text
// never shrinks, so it keeps Figma's 162px.
export default function CaseNav({ sections }: { sections: CaseSection[] }) {
  const navigate = useNavigate();
  const [active, setActive] = useState(0);

  useEffect(() => {
    const update = () => {
      const line = window.innerHeight * 0.35;
      let index = 0;
      sections.forEach((section, i) => {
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
  }, [sections]);

  // Our own glide to the section rather than the browser's smooth scroll,
  // which Chrome drops if anything else touches the scroll position on the
  // way (a wheel glide still settling, a block revealing). It stops any wheel
  // glide first, re-measures the section every frame so it lands right even
  // if the page shifts, and gives way to the user's own wheel, keys or touch.
  const glide = useRef(0);
  useEffect(() => () => cancelAnimationFrame(glide.current), []);
  const scrollTo = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    stopSmoothScroll();
    cancelAnimationFrame(glide.current);
    const from = window.scrollY;
    const targetY = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      return Math.max(0, Math.min(max, el.getBoundingClientRect().top + window.scrollY - SCROLL_OFFSET));
    };
    // Longer trips take a little longer, within 0.8 to 1.4s.
    const duration = Math.min(1400, Math.max(800, Math.abs(targetY() - from) * 0.15));
    const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    let start = 0;
    const cancel = () => {
      cancelAnimationFrame(glide.current);
      window.removeEventListener("wheel", cancel);
      window.removeEventListener("touchstart", cancel);
      window.removeEventListener("keydown", cancel);
    };
    window.addEventListener("wheel", cancel, { passive: true });
    window.addEventListener("touchstart", cancel, { passive: true });
    window.addEventListener("keydown", cancel);
    const step = (time: number) => {
      if (!start) start = time;
      const t = Math.min(1, (time - start) / duration);
      window.scrollTo({ top: from + (targetY() - from) * easeInOut(t), behavior: "instant" });
      if (t < 1) glide.current = requestAnimationFrame(step);
      else cancel();
    };
    glide.current = requestAnimationFrame(step);
  };

  return (
    <nav aria-label="Case study sections" className="sticky top-0 w-[162px] pt-[35px] pb-[35px]">
      <button className="flex items-center gap-[13.5px]" onClick={() => navigate("/")} type="button">
        <span className="flex rotate-180 items-center justify-center">
          <span className="relative h-0 w-[15.375px]">
            <span className="absolute inset-[-8.28px_-7.32%]">
              <img alt="" className="block size-full max-w-none" src="/assets/shared/back-arrow.svg" />
            </span>
          </span>
        </span>
        <span className="nm h-[28px] w-[64px] text-left type-subtitle text-black">Home</span>
      </button>

      {/* Figma's "nav": 40px above and below the rows, rows 20px apart; the
          selected row's text moves right to make room for its dot. */}
      <div className="mt-[20px] flex w-[162px] flex-col gap-[20px] py-[40px]">
        {sections.map((section, i) => {
          const selected = i === active;
          return (
            <button
              aria-current={selected ? "true" : undefined}
              className="group relative h-[21px] w-full text-left"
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
