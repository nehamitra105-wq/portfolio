import { useLayoutEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { isMediaDownloading, isMediaPending, type Media } from "../site/media";
import { useIsMobile } from "../site/useIsMobile";

const L = "/assets/loader";
const FADE_MS = 500;
// The page is covered in white the moment anything on it is still loading;
// the CD and arc only show if it takes longer than this, so quick (cached)
// page changes just fade in.
const GRAPHIC_AFTER_MS = 250;
// Pictures and videos can appear a moment after the page does, so the page
// keeps being checked until nothing new has turned up for a little while.
// There's no time limit: the cover stays until every asset has loaded.
const CHECK_EVERY_MS = 100;
const MIN_CHECK_MS = 400;
const QUIET_CHECKS = 3;
// After this long a note fades in under the CD.
const SLOW_AFTER_MS = 10000;

// The arc: a circle round the CD that fills clockwise from the top as the
// page loads, with the star at its tip.
const CENTER = 115;
const RADIUS = 114;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
// Each step of the arc eases in and out over at least a second, even when
// the page has already loaded.
const PROGRESS_MS = 1000;

// Every picture and video on the page (not the loader's own), however far
// down it is.
function pageMedia() {
  return Array.from(document.querySelectorAll<Media>("img, video")).filter(
    (el) => !el.closest("[data-page-loader]") && Boolean(el.getAttribute("src") || el.querySelector("source")),
  );
}

// The fonts count as one more thing to load.
const fontsLoading = () => document.fonts.status === "loading";

// "loading screen" (2085:26105): a CD turning as slowly as the home CD, with
// the arc showing how much of the page has loaded. Covers a page until every
// picture and video on it is ready, then fades out once the arc closes.
export default function PageLoader() {
  const { pathname } = useLocation();
  // On phones the frame scale makes the graphic tiny, so it's shown at twice that.
  const graphicZoom = useIsMobile() ? "calc(var(--frame-zoom, 1) * 2)" : "var(--frame-zoom, 1)";
  const [visible, setVisible] = useState(false);
  const [showGraphic, setShowGraphic] = useState(false);
  const [progress, setProgress] = useState(0);
  // A fresh arc for each page, so it starts empty rather than winding back.
  const [run, setRun] = useState(0);
  // The loader's own CD (preloaded from index.html): the graphic waits for it
  // so it never shows half drawn either.
  // A case study's loader turns that case study's own disc instead.
  const caseDisc = pathname === "/nest" ? "nest" : pathname === "/reforma" ? "reforma" : null;
  const cdSrc = caseDisc ? `${L}/disc-${caseDisc}.webp` : `${L}/cd-glare.png`;
  const [readyCd, setReadyCd] = useState("");
  const cdReady = readyCd === cdSrc;
  const [slow, setSlow] = useState(false);

  // Runs before the new page is painted, so a half-loaded page never shows.
  useLayoutEffect(() => {
    let cancelled = false;
    let checkTimer = 0;
    let graphicTimer = 0;
    let slowTimer = 0;
    let hideTimer = 0;
    let covering = false;
    let graphicShown = false;
    let quiet = 0;
    let waitedForFonts = false;
    const seen = new Set<Media>();
    const startedAt = performance.now();

    const check = () => {
      if (cancelled) return;
      const media = pageMedia();
      for (const el of media) if (isMediaPending(el)) seen.add(el);
      const fonts = fontsLoading();
      if (fonts) waitedForFonts = true;
      const steps = seen.size + (waitedForFonts ? 1 : 0);
      const pending = [...seen].filter((el) => el.isConnected && isMediaPending(el)).length + (fonts ? 1 : 0);
      // Cover only when something is still downloading (cached pictures just
      // need a moment to decode); once covered, wait for decoding too so
      // nothing paints half drawn.
      if (!covering && (fonts || media.some(isMediaDownloading))) {
        covering = true;
        setProgress(0);
        setRun((value) => value + 1);
        setVisible(true);
        setSlow(false);
        slowTimer = window.setTimeout(() => setSlow(true), SLOW_AFTER_MS);
        graphicTimer = window.setTimeout(() => {
          graphicShown = true;
          setShowGraphic(true);
        }, GRAPHIC_AFTER_MS);
      }
      // Never goes backwards, even when more pictures turn up.
      if (steps) setProgress((value) => Math.max(value, (steps - pending) / steps));
      quiet = pending ? 0 : quiet + 1;
      const elapsed = performance.now() - startedAt;
      if (quiet >= QUIET_CHECKS && elapsed >= MIN_CHECK_MS) {
        if (!covering) return;
        window.clearTimeout(graphicTimer);
        window.clearTimeout(slowTimer);
        setProgress(1);
        // Let the arc close before fading out (straight away if it never
        // showed).
        hideTimer = window.setTimeout(() => setVisible(false), graphicShown ? PROGRESS_MS : 0);
        return;
      }
      checkTimer = window.setTimeout(check, CHECK_EVERY_MS);
    };
    check();

    return () => {
      cancelled = true;
      window.clearTimeout(checkTimer);
      window.clearTimeout(graphicTimer);
      window.clearTimeout(slowTimer);
      window.clearTimeout(hideTimer);
    };
  }, [pathname]);

  const ease = `${PROGRESS_MS}ms cubic-bezier(0.65, 0, 0.35, 1)`;

  return (
    <div
      aria-hidden={!visible}
      aria-label="Loading"
      aria-valuenow={Math.round(progress * 100)}
      className="fixed inset-0 z-[45] flex items-center justify-center bg-white transition-opacity ease-out"
      data-page-loader
      role="progressbar"
      onTransitionEnd={(event) => event.target === event.currentTarget && !visible && setShowGraphic(false)}
      style={{
        opacity: visible ? 1 : 0,
        pointerEvents: visible ? "auto" : "none",
        // Covers instantly, fades away.
        transitionDuration: visible ? "0ms" : `${FADE_MS}ms`,
      }}
    >
      <div
        className="relative size-[230px] transition-opacity duration-300"
        style={{ zoom: graphicZoom, opacity: showGraphic && cdReady ? 1 : 0 }}
      >
        {/* Opening a case study, its own disc (from the shelf) turns. */}
        <img
          alt=""
          className={`absolute max-w-none animate-[spin_12s_linear_infinite] object-cover ${
            caseDisc ? "top-[10.5px] left-[10.5px] size-[209px]" : "top-[10px] left-[9px] h-[209px] w-[212px]"
          }`}
          key={caseDisc ?? "cd"}
          onLoad={(event) => event.currentTarget.decode().then(() => setReadyCd(cdSrc), () => setReadyCd(cdSrc))}
          ref={(img) => {
            if (img?.complete && img.naturalWidth) setReadyCd(cdSrc);
          }}
          src={cdSrc}
        />
        <svg className="absolute inset-0 -rotate-90 overflow-visible" fill="none" key={`arc-${run}`} viewBox="0 0 230 230">
          <circle
            cx={CENTER}
            cy={CENTER}
            r={RADIUS}
            stroke="black"
            strokeDasharray={CIRCUMFERENCE}
            strokeDashoffset={CIRCUMFERENCE * (1 - progress)}
            strokeLinecap="round"
            strokeWidth={2}
            style={{ transition: `stroke-dashoffset ${ease}` }}
          />
        </svg>
        {/* The star rides the tip of the arc. */}
        <div className="absolute inset-0" key={`star-${run}`} style={{ rotate: `${progress * 360}deg`, transition: `rotate ${ease}` }}>
          <div className="absolute size-[14.8px]" style={{ left: CENTER - 7.4, top: CENTER - RADIUS - 7.4 }}>
            {/* White behind the star so the arc doesn't show through it. */}
            <div className="absolute inset-[-2px] rounded-full bg-white" />
            <div className="absolute inset-[-13.89%]">
              <img alt="" className="block size-full max-w-none" src={`${L}/star-glow.svg`} />
            </div>
            <div className="absolute inset-[-40.56%]">
              <img alt="" className="block size-full max-w-none" src={`${L}/star.svg`} />
            </div>
          </div>
        </div>
        {/* Shown when loading runs long, in the style of the home page's
            "Click to see case studies!" hint. */}
        <p
          className="nm absolute left-1/2 w-max -translate-x-1/2 type-body text-black transition-all duration-300 ease-in-out"
          style={{ top: slow ? 250 : 220, opacity: slow ? 1 : 0 }}
        >
          i promise it’s worth it
        </p>
      </div>
    </div>
  );
}
