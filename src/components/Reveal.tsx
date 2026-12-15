import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

// Fades its children in and up once, either straight away (`onLoad`, for the
// hero) or when it scrolls into view.
export default function Reveal({
  children,
  className = "",
  delay = 0,
  duration = 1250,
  onLoad = false,
  style,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  duration?: number;
  onLoad?: boolean;
  style?: CSSProperties;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(onLoad);
  // Once faded in, the animation comes off. Left on (its fill holds the end
  // state), Chrome keeps the whole block as a fixed-size layer, and anything
  // drawn past its edges, like a persona card dragged out of its box, is
  // never erased there, leaving stale strips behind.
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (onLoad || !ref.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "0px 0px -10% 0px" },
    );
    // Watch the content itself: when it's absolutely positioned the wrapper
    // has no size of its own.
    observer.observe(ref.current.firstElementChild ?? ref.current);
    return () => observer.disconnect();
  }, [onLoad]);

  return (
    <div
      className={`${className} ${done ? "" : visible ? "fade-up" : "opacity-0"}`}
      onAnimationEnd={(event) => {
        // Only its own fade, not animations inside it bubbling up.
        if (event.target === ref.current && event.animationName === "fade-up") setDone(true);
      }}
      ref={ref}
      style={{ ...style, ["--fade-delay" as string]: `${delay}ms`, ["--fade-duration" as string]: `${duration}ms` }}
    >
      {children}
    </div>
  );
}
