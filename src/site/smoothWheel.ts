// Smooth wheel scrolling for the whole site, like Google Docs: a mouse wheel
// moves the page in steps, so each notch is added to a target and the page
// glides toward it every frame instead of jumping. However fast or far the
// wheel turns, the page keeps moving in one continuous, easing motion.
//
// Left alone: pinch-zoom (ctrl + wheel), sideways wheel and trackpad swipes
// that are mostly sideways, and wheels over an element that scrolls on its
// own. Anything else that moves the page (the scrollbar, keys, links, a
// page's own animation) cancels the glide, and the next wheel starts from
// wherever the page is.

// How quickly the page closes on its target: the gap shrinks by about 63%
// every TIME_CONSTANT ms.
const TIME_CONSTANT = 110;
// Pixels per wheel line, for wheels that report lines rather than pixels.
const LINE = 40;

let target = 0;
let current = 0;
let frame = 0;
let last = 0;
// Wheel events a page has handled itself this frame (see claimWheel).
const claimed = new WeakSet<Event>();
let pending: { event: WheelEvent; delta: number }[] = [];

const maxScroll = () => document.documentElement.scrollHeight - window.innerHeight;
const clamp = (y: number) => Math.max(0, Math.min(maxScroll(), y));

// A page that takes over the wheel for its own animation (home's CD landing)
// calls this with the event, so its scroll isn't also glided.
export function claimWheel(event: Event) {
  claimed.add(event);
}

// Stops any glide in progress, e.g. before a scripted scroll.
export function stopSmoothScroll() {
  cancelAnimationFrame(frame);
  frame = 0;
  pending = [];
}

// True when the element under the cursor, or one of its ancestors, can
// scroll vertically in this direction itself.
function scrollsOnItsOwn(start: EventTarget | null, down: boolean) {
  for (let el = start instanceof Element ? start : null; el && el !== document.body && el !== document.documentElement; el = el.parentElement) {
    const { overflowY } = getComputedStyle(el);
    if ((overflowY === "auto" || overflowY === "scroll") && el.scrollHeight > el.clientHeight + 1) {
      if (down ? el.scrollTop + el.clientHeight < el.scrollHeight - 1 : el.scrollTop > 0) return true;
    }
  }
  return false;
}

function step(time: number) {
  // Pages handle the wheel after this listener; by now they have had their
  // say, so drop the steps they claimed.
  for (const { event, delta } of pending) if (!claimed.has(event)) target = clamp(target + delta);
  pending = [];

  // Something else moved the page since the last frame: follow it instead.
  if (Math.abs(window.scrollY - current) > 2) {
    stopSmoothScroll();
    return;
  }
  const dt = last ? Math.min(64, time - last) : 16;
  last = time;
  current += (target - current) * (1 - Math.exp(-dt / TIME_CONSTANT));
  if (Math.abs(target - current) < 0.5) current = target;
  window.scrollTo({ top: current, behavior: "instant" });
  // Keep the value the browser actually settled on (it rounds).
  current = window.scrollY;
  frame = current === target || Math.abs(target - current) < 0.5 ? 0 : requestAnimationFrame(step);
}

function onWheel(event: WheelEvent) {
  if (event.ctrlKey || event.defaultPrevented) return;
  if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
  const delta = event.deltaY * (event.deltaMode === 1 ? LINE : event.deltaMode === 2 ? window.innerHeight : 1);
  if (delta === 0 || scrollsOnItsOwn(event.target, delta > 0)) return;
  event.preventDefault();
  if (!frame) {
    // Starting fresh: from wherever the page is now.
    current = target = window.scrollY;
    last = 0;
    frame = requestAnimationFrame(step);
  }
  pending.push({ event, delta });
}

let installed = false;
export function installSmoothWheel() {
  if (installed || typeof window === "undefined") return;
  installed = true;
  window.addEventListener("wheel", onWheel, { passive: false });
}
