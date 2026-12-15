import { useEffect, useRef, useState } from "react";
import { ARROW_CORE } from "./reforma/IterationComments";

type CursorState = "normal" | "play" | "progress" | "email" | "hidden";

// Normal is a 32px dot; play and email are 40px circles with an icon, and
// "in progress" (2171:6173) is a fully rounded 216 x 40 pill with a lock and a note.
const BOX: Record<CursorState, { width: number; height: number; radius: number }> = {
  normal: { width: 32, height: 32, radius: 16 },
  play: { width: 40, height: 40, radius: 20 },
  progress: { width: 216.4, height: 40, radius: 20 },
  email: { width: 40, height: 40, radius: 20 },
  // Somewhere that draws its own cursor (the reforma iteration screens): the
  // circle shrinks into the comment arrow's body as the arrow grows out of it.
  hidden: { width: 6, height: 6, radius: 3 },
};
const SAMPLE_EVERY_MS = 80;

// The site's own cursor (the "cursor states" component). Any element can ask
// for a different state with data-cursor="play", "progress" or "email", or
// data-cursor="hidden" where it draws its own. It's a
// white circle blended by difference, so it inverts whatever is under it like
// a mask; the icons are cut out of it in black, showing the colours as they are.
export default function CustomCursor() {
  const ref = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<CursorState>("normal");
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!window.matchMedia("(pointer: fine)").matches) return;
    document.documentElement.classList.add("custom-cursor");

    let lastSample = 0;
    let point = { x: 0, y: 0 };
    let sampleTimer = 0;
    // The state comes from whatever is under the cursor: the element that got
    // the event, or (when the page scrolls under a still mouse) whatever is
    // there now.
    const readState = (target: Element | null) => {
      const owner = target?.closest?.("[data-cursor]");
      setState((owner?.getAttribute("data-cursor") as CursorState) ?? "normal");
    };
    const sample = () => {
      lastSample = performance.now();
      readState(document.elementFromPoint(point.x, point.y));
    };

    const handleMove = (event: PointerEvent) => {
      point = { x: event.clientX, y: event.clientY };
      if (ref.current) ref.current.style.transform = `translate(${event.clientX}px, ${event.clientY}px)`;
      readState(event.target as Element | null);
      setVisible(true);
      // Check what's underneath now and then, and once more after stopping
      // so it settles on the right state.
      window.clearTimeout(sampleTimer);
      if (performance.now() - lastSample > SAMPLE_EVERY_MS) sample();
      sampleTimer = window.setTimeout(sample, SAMPLE_EVERY_MS);
    };
    const handleScroll = () => {
      window.clearTimeout(sampleTimer);
      if (performance.now() - lastSample > SAMPLE_EVERY_MS) sample();
      sampleTimer = window.setTimeout(sample, SAMPLE_EVERY_MS);
    };
    const handleLeave = () => setVisible(false);

    window.addEventListener("pointermove", handleMove);
    window.addEventListener("scroll", handleScroll, { passive: true });
    document.documentElement.addEventListener("pointerleave", handleLeave);
    return () => {
      window.clearTimeout(sampleTimer);
      document.documentElement.classList.remove("custom-cursor");
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("scroll", handleScroll);
      document.documentElement.removeEventListener("pointerleave", handleLeave);
    };
  }, []);

  const { width, height, radius } = BOX[state];
  // Centred on the pointer, except when turning into the comment arrow.
  const centre = state === "hidden" ? ARROW_CORE : { x: 0, y: 0 };
  // Morphing into or out of the arrow runs on the slow 600ms curve.
  const last = useRef(state);
  const morph = state === "hidden" || last.current === "hidden";
  useEffect(() => {
    last.current = state;
  }, [state]);

  return (
    <div aria-hidden className="pointer-events-none fixed top-0 left-0 z-[1000] mix-blend-difference" ref={ref}>
      <div
        className="flex items-center justify-center overflow-hidden transition-[width,height,margin,border-radius,opacity] duration-200 ease-out"
        style={{
          width,
          height,
          margin: `${centre.y - height / 2}px 0 0 ${centre.x - width / 2}px`,
          ...(morph && {
            transitionDuration: "600ms, 600ms, 600ms, 600ms, 300ms",
            transitionTimingFunction: "cubic-bezier(0.22, 1, 0.36, 1)",
            // Going in, it stays visible while it shrinks into the arrow.
            transitionDelay: state === "hidden" ? "0ms, 0ms, 0ms, 0ms, 200ms" : "0ms",
          }),
          borderRadius: radius,
          backgroundColor: "#fff",
          color: "#000",
          opacity: visible && state !== "hidden" ? 1 : 0,
        }}
      >
        {state === "play" && (
          <svg fill="none" height={40} viewBox="0 0 32 32" width={40}>
            <path
              d="M11.9999 12.3058C11.9998 12.1201 12.0462 11.9376 12.1343 11.7769C12.2224 11.6161 12.3492 11.4828 12.5017 11.3903C12.6543 11.2978 12.8273 11.2494 13.0032 11.25C13.1792 11.2506 13.3518 11.3003 13.5038 11.3939L19.5018 15.087C19.6532 15.1797 19.7789 15.3127 19.8663 15.4728C19.9537 15.6328 19.9997 15.8143 19.9999 15.999C20 16.1837 19.9543 16.3653 19.8671 16.5255C19.78 16.6857 19.6545 16.8189 19.5033 16.9119L13.5038 20.6061C13.3518 20.6997 13.1792 20.7494 13.0032 20.75C12.8273 20.7506 12.6543 20.7022 12.5017 20.6097C12.3492 20.5172 12.2224 20.3839 12.1343 20.2231C12.0462 20.0624 11.9998 19.8799 11.9999 19.6942V12.3058Z"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.25}
            />
          </svg>
        )}
        {state === "progress" && (
          <span className="flex shrink-0 items-center gap-[10px] px-[16px] whitespace-nowrap">
            <svg className="shrink-0" fill="none" height={14.4} viewBox="-1 -0.5 12.25 12.25" width={14.4}>
              <path
                d="M1.625 5.125H8.625C9.17729 5.125 9.625 5.57272 9.625 6.125V9.625C9.625 10.1773 9.17729 10.625 8.625 10.625H1.625C1.07272 10.625 0.625 10.1773 0.625 9.625V6.125C0.625 5.57272 1.07272 5.125 1.625 5.125Z"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.25}
              />
              <path
                d="M2.625 5.125V3.125C2.625 2.46196 2.88839 1.82607 3.35723 1.35723C3.82607 0.888392 4.46196 0.625 5.125 0.625C5.78804 0.625 6.42393 0.888392 6.89277 1.35723C7.36161 1.82607 7.625 2.46196 7.625 3.125V5.125"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.25}
              />
            </svg>
            <span className="nm type-body">Case study in progress!</span>
          </span>
        )}
        {state === "email" && (
          <svg fill="none" height={14.4} viewBox="0 0 14.4 14.4" width={14.4}>
            <path
              d="M6.54812 7.85166C6.43345 7.7372 6.29679 7.64714 6.14638 7.58692L1.38838 5.67892C1.33157 5.65613 1.28309 5.6165 1.24946 5.56536C1.21582 5.51422 1.19863 5.45401 1.2002 5.39282C1.20176 5.33162 1.22201 5.27238 1.25822 5.22302C1.29444 5.17367 1.34488 5.13658 1.40278 5.11672L12.8028 1.21672C12.8559 1.19752 12.9135 1.19386 12.9686 1.20616C13.0238 1.21846 13.0743 1.24622 13.1143 1.28619C13.1543 1.32616 13.182 1.37668 13.1943 1.43185C13.2066 1.48703 13.203 1.54456 13.1838 1.59772L9.28378 12.9977C9.26392 13.0556 9.22683 13.1061 9.17748 13.1423C9.12813 13.1785 9.06888 13.1987 9.00769 13.2003C8.94649 13.2019 8.88629 13.1847 8.83514 13.151C8.784 13.1174 8.74438 13.0689 8.72158 13.0121L6.81358 8.25292C6.75309 8.10262 6.66279 7.96612 6.54812 7.85166ZM6.54812 7.85166L13.1124 1.28872"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.2}
            />
          </svg>
        )}
      </div>
    </div>
  );
}
