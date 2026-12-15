import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import CaseNav, { type CaseSection } from "../components/CaseNav";
import { NextProject } from "../components/nest/NestComponents";
import { COLUMN_W, ScaleProvider, useScale, useWidth } from "../components/nest/flow";
import { ColorPalette, HiFiScreens, ModeSwitch } from "../components/reforma/Branding";
import Iterations from "../components/reforma/Iterations";
import JourneyMap from "../components/reforma/JourneyMap";
import { asset, Pitch, Scaled, SideBySide } from "../components/reforma/kit";
import Moodboard from "../components/reforma/Moodboard";
import PersonaStack from "../components/reforma/PersonaStack";
import Sitemap from "../components/reforma/Sitemap";
import Reveal from "../components/Reveal";
import SiteFooter from "../components/SiteFooter";
import { caseStudyBySlug } from "../site/caseStudies";

// Figma's "slow" curve over its 1.25s, as on the nest case study.
const FADE_MS = 1250;
const SLOW = "cubic-bezier(0.22, 1, 0.36, 1)";
// The cover (1466 x 471 at 20, 20 in the 1506 frame), scaling with the window.
const BANNER = { x: 20, w: 1466, h: 471, radius: 40 };

const SECTIONS: CaseSection[] = [
  { label: "Overview", id: "reforma-overview" },
  { label: "Research", id: "reforma-research" },
  { label: "Iterations", id: "reforma-iterations" },
  { label: "Branding", id: "reforma-branding" },
  { label: "Final Product", id: "reforma-final" },
];

// A block of the page, anchored to the Figma frame: `top`/`bottom` are its
// content's box in the frame and `next` where the following block starts. At
// the page's scale it takes Figma's room; when its text needs more (a narrow
// window) it pushes the rest down, keeping Figma's gap below it. It fades in
// and rises a little as it comes on screen.
function Block({ top, bottom, next, id, children, className = "" }: { top: number; bottom: number; next: number; id?: string; children: ReactNode; className?: string }) {
  const scale = useScale();
  return (
    <section className={`flex flex-col ${className}`} id={id} style={{ minHeight: (next - top) * scale }}>
      <Reveal duration={FADE_MS}>{children}</Reveal>
      <div className="shrink-0" style={{ height: (next - bottom) * scale }} />
    </section>
  );
}

// "metadata block": eyebrow, headline, then roles, date, team and skills.
function Metadata() {
  const column = (label: string, values: string[]) => (
    <div className="flex flex-col">
      <p className="opacity-50">{label}</p>
      <div className="mt-[17px] flex flex-col gap-[17px]">
        {values.map((value) => (
          <p key={value}>{value}</p>
        ))}
      </div>
    </div>
  );
  return (
    <div className="nm text-black">
      <p className="type-label">Reforma AI</p>
      {/* As wide as the column (Figma's text box), wrapping only when it runs out. */}
      <p className="mt-[7px] type-title">
        Designing a mobile app for AI form tracking technology in boutique fitness
      </p>
      <div className="mt-[35px] grid grid-cols-[minmax(0,276fr)_minmax(0,265fr)_minmax(0,278fr)_minmax(max-content,179fr)] gap-x-[16px] type-subtitle">
        {column("Roles", ["Brand Designer", "UX Designer"])}
        {column("Date", ["Summer 2025"])}
        {column("Team", ["1 Founder", "1 Designer (Me)", "1 Developer"])}
        {column("Skills", ["Wireframing", "Design Systems", "Scalable Design", "WCAG Accessibility"])}
      </div>
    </div>
  );
}

// A picture of the frame at the page's scale.
function Picture({ src, w, h, alt = "" }: { src: string; w: number; h: number; alt?: string }) {
  return (
    <Scaled h={h} w={w}>
      <img alt={alt} className="block size-full max-w-none select-none" draggable={false} loading="lazy" src={asset(src)} />
    </Scaled>
  );
}

// "solution preview": from raw data, through the score, to results. The
// graphic (649 x 385) is drawn in layers so its three 89s can play the
// "numbs" component (2553:34806) as it comes on screen: all three start
// stacked 46px left of the faintest one, invisible, behind the tracking
// graphic, then fan out to their places together (smart animate, 1.25s slow).
const NINES_FROM = 217.7 - 46;
const NINES_MS = 1250;
const NINES = [
  { x: 253.7, opacity: 0.36 },
  { x: 295.7, opacity: 1 },
  { x: 217.7, opacity: 0.14 },
];
function SolutionGraphic() {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShown(true);
          io.disconnect();
        }
      },
      { threshold: 0.4 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div className="absolute inset-0" ref={ref}>
      {NINES.map((nine) => (
        <img
          alt=""
          className="absolute block max-w-none"
          draggable={false}
          key={nine.x}
          src={asset("solution-89.svg")}
          style={{
            left: nine.x,
            top: 122.5,
            width: 157,
            height: 165,
            opacity: shown ? nine.opacity : 0,
            transform: `translate3d(${shown ? 0 : NINES_FROM - nine.x}px, 0, 0)`,
            willChange: "transform, opacity",
            transition: `opacity ${NINES_MS}ms ${SLOW}, transform ${NINES_MS}ms ${SLOW}`,
          }}
        />
      ))}
      {/* In front of the 89s, so they slide out from behind it. */}
      <img alt="" className="absolute z-[1] block max-w-none" draggable={false} src={asset("solution-tracking.svg")} style={{ left: 0, top: 62, width: 263, height: 266 }} />
      <img alt="" className="absolute block max-w-none" draggable={false} src={asset("solution-phone.webp")} style={{ left: 454, top: -10, width: 198.3, height: 405.3 }} />
    </div>
  );
}

function Solution() {
  const scale = useScale();
  return (
    <div className="nm flex flex-wrap items-center justify-between gap-y-[16px] type-section text-black" style={{ columnGap: 24 * scale }}>
      <p className="pl-[8px] whitespace-nowrap">From raw data...</p>
      <div className="relative" style={{ width: 649 * scale, height: 385 * scale }}>
        <div className="absolute top-0 left-0 origin-top-left" style={{ width: 649, height: 385, transform: `scale(${scale})` }}>
          <SolutionGraphic />
        </div>
      </div>
      <p className="pr-[6px] whitespace-nowrap">...to results</p>
    </div>
  );
}

// "my role": the two roles beside the portrait.
function Roles() {
  const scale = useScale();
  return (
    <div className="grid items-center" style={{ gridTemplateColumns: `minmax(0, 625px) ${325 * scale}px`, justifyContent: "space-between", columnGap: 32 * scale }}>
      <div className="nm flex flex-col text-black">
        <p className="type-subtitle">[ My Roles ]</p>
        <p className="mt-[44px] type-section">UX Designer</p>
        <p className="mt-[8px] type-body">
          I walked the founder through user journeys, created a sitemap to organize the information architecture and fleshed out the screens of the mobile app.
        </p>
        <p className="mt-[40px] type-section">Brand Designer</p>
        <p className="mt-[8px] type-body">
          I defined a new visual style for the brand, as requested by the founder. and created a new style guide that was later applied to the high-fidelity wireframes.
        </p>
      </div>
      <img alt="" className="block" src={asset("roles.webp")} style={{ width: 325 * scale }} />
    </div>
  );
}

// "high-fidelity wireframes": the screens in dark or light mode, with the
// switch beside the copy.
function HiFi() {
  const scale = useScale();
  const [dark, setDark] = useState(true);
  return (
    <div className="flex flex-col">
      <SideBySide
        aside={<ModeSwitch dark={dark} onToggle={() => setDark((d) => !d)} />}
        body="Using the style guide, I applied the colors to key UI screens and created dark and light mode versions, intentionally creating contrast without drop shadows."
        title="High-fidelity Wireframes"
      />
      <div style={{ marginTop: 78 * scale }}>
        <HiFiScreens dark={dark} />
      </div>
    </div>
  );
}

// "product showcase" (1046 x 1574): the final product's cards, each built
// from its Figma layers (the original screenshots, not a flattened picture,
// so they stay sharp). As a card comes on screen its graphics fade up into
// place one after another; the JETSET Reformer card and the third card's
// phone slide in from the right instead, and the third card's 74 grows out of
// its point on the graph.
type Layer = {
  src: string;
  x: number;
  y: number;
  w: number;
  h: number;
  // up: fade up from below. right: slide in from the right. grow: scale up
  // from (ox, oy), in the layer's own px.
  enter?: "up" | "right" | "grow";
  origin?: [number, number];
  delay?: number;
};
type Final = { x: number; y: number; w: number; copyW: number; title: string; body: string; layers: Layer[] };
const FINALS: Final[] = [
  {
    x: 0,
    y: 0,
    w: 502,
    copyW: 438,
    title: "/  Collect data from workout classes",
    body: "Start a workout in the app to activate Reforma's technology, which will track your form throughout the workout class.",
    layers: [
      { src: "final-workout.webp", x: 32, y: 163, w: 238, h: 486 },
      // On top of the phone, coming in from the right.
      { src: "final-jetset.webp", x: 239, y: 249, w: 238, h: 214, enter: "right", delay: 200 },
    ],
  },
  {
    x: 542,
    y: 0,
    w: 502,
    copyW: 438,
    title: "/  Track your form with form scores",
    body: "See your current form accuracy with the form score, as well as your last workout summary based on your most recent class.",
    layers: [
      { src: "final-summary.webp", x: 32, y: 204, w: 198, h: 406 },
      { src: "final-result.webp", x: 273, y: 155, w: 197, h: 402, delay: 150 },
    ],
  },
  {
    x: 0,
    y: 538,
    w: 1046,
    copyW: 542,
    title: "/   Follow your form score progress",
    body: "View your form score history, achievements, and overall exercise statistics to keep track of your progress with Reforma",
    layers: [
      { src: "final-graph.svg", x: 33, y: 92, w: 481, h: 271 },
      { src: "final-74.svg", x: 33, y: 92, w: 481, h: 271, enter: "grow", origin: [363.97, 103.708], delay: 250 },
      { src: "final-exercise.webp", x: 33, y: 361, w: 469, h: 121, delay: 150 },
      { src: "final-result.webp", x: 617, y: 36, w: 387, h: 791, enter: "right", delay: 100 },
    ],
  },
  {
    x: 0,
    y: 1076,
    w: 606,
    copyW: 542,
    title: "/   Discover classes and studios that are using Reforma",
    body: "Find classes tailored to your workout needs with an interactive map and filtering features. Book classes that you're interested in from the app.",
    layers: [
      { src: "final-explore.webp", x: 32, y: 128, w: 250, h: 511 },
      { src: "final-class.webp", x: 324, y: 160, w: 250, h: 511, delay: 150 },
    ],
  },
  {
    x: 646,
    y: 1076,
    w: 398,
    copyW: 334,
    title: "/   Customize your Reforma experience",
    body: "Enter referral codes to receive a discount and manage reservations on your profile.",
    layers: [{ src: "final-profile.webp", x: 85, y: 120, w: 229, h: 469 }],
  },
];
// Entrances ease in and out over a slow 800ms, starting a beat after the
// card is half on screen.
const ENTER = "800ms cubic-bezier(0.45, 0, 0.15, 1)";
const ENTER_LEAD_MS = 200;
const HIDDEN: Record<NonNullable<Layer["enter"]>, string> = {
  up: "translate3d(0, 48px, 0)",
  right: "translate3d(80px, 0, 0)",
  grow: "scale(0)",
};
function FinalCard({ card }: { card: Final }) {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShown(true);
          io.disconnect();
        }
      },
      { threshold: 0.5 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div
      className="absolute overflow-hidden rounded-[20px] border-[0.5px] border-[#a0a0a0] bg-white"
      ref={ref}
      style={{ left: card.x, top: card.y, width: card.w, height: 498 }}
    >
      {card.layers.map((layer, i) => {
        const enter = layer.enter ?? "up";
        return (
          <img
            alt=""
            className="absolute block max-w-none select-none"
            draggable={false}
            key={i}
            src={asset(layer.src)}
            style={{
              // The border is inside the card in Figma; layers keep Figma's place.
              left: layer.x - 0.5,
              top: layer.y - 0.5,
              width: layer.w,
              height: layer.h,
              opacity: shown ? 1 : 0,
              transform: shown ? "none" : HIDDEN[enter],
              transformOrigin: layer.origin ? `${layer.origin[0]}px ${layer.origin[1]}px` : undefined,
              transition: `opacity ${ENTER} ${ENTER_LEAD_MS + (layer.delay ?? 0)}ms, transform ${ENTER} ${ENTER_LEAD_MS + (layer.delay ?? 0)}ms`,
            }}
          />
        );
      })}
      <div className="nm absolute top-[31.5px] left-[31.5px] flex flex-col gap-[10px] text-black" style={{ width: card.copyW }}>
        <p className="type-subtitle whitespace-pre-wrap">{card.title}</p>
        <p className="type-body">{card.body}</p>
      </div>
    </div>
  );
}
function Showcase() {
  return (
    <Scaled h={1574} w={1046}>
      {FINALS.map((card) => (
        <FinalCard card={card} key={card.title} />
      ))}
    </Scaled>
  );
}

// "takeaway block": the final screens beside the two takeaways.
function Takeaways() {
  const scale = useScale();
  return (
    <div className="grid items-center" style={{ gridTemplateColumns: `${393 * scale}px minmax(0, 593px)`, columnGap: 59 * scale }}>
      <img alt="" className="block" src={asset("takeaway.webp")} style={{ width: 393 * scale }} />
      <div className="nm flex flex-col text-black">
        <p className="type-section">Advocate for the user</p>
        <p className="mt-[8px] type-body">
          The value of a UX designer comes from their ability to be the voice of the user, which I learned as I advocated for decisions that supported usability and
          feasibility.
        </p>
        <p className="mt-[40px] type-section">Ownership extends beyond a timeline</p>
        <p className="mt-[8px] type-body">
          As the sole designer, I realized that all key design decisions were my responsibility, so I had to make sure I could back each of my suggestions with proper
          reasoning.
        </p>
      </div>
    </div>
  );
}

// "reforma case study": the cover, then the case study in a column beside the
// sticky section nav, then the next project and the footer.
export default function Reforma() {
  const next = caseStudyBySlug("ribbon")!;
  const [mainRef, mainWidth] = useWidth<HTMLElement>();
  const [pageWidth, setPageWidth] = useState(() => document.documentElement.clientWidth);
  useEffect(() => {
    const update = () => setPageWidth(document.documentElement.clientWidth);
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);
  // As on the nest page: 100 of every 1506 of the window's width from the
  // edge to the nav, from the nav to the column, and right of the column; the
  // nav keeps its 162px and the column takes the rest, up to 1044.
  const page = Math.min(1, pageWidth / 1506);
  const showNav = pageWidth >= 1000;
  const columns = showNav ? "162px minmax(0, 1044px)" : "minmax(0, 1fr)";
  const scale = mainWidth > 0 ? Math.min(1, mainWidth / COLUMN_W) : 1;

  useLayoutEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="page-clip">
      <Reveal onLoad duration={FADE_MS} style={{ padding: BANNER.x * page }}>
        <img
          alt="Reforma: move smarter, move safer, move stronger."
          className="block w-full select-none bg-[#2d0d11]"
          draggable={false}
          src={asset("banner.webp")}
          style={{ aspectRatio: `${BANNER.w} / ${BANNER.h}`, borderRadius: BANNER.radius * page }}
        />
      </Reveal>

      <ScaleProvider value={scale}>
        <div
          className="nest-flow justify-center"
          style={{ paddingTop: Math.max(0, 35 * scale - BANNER.x * page), paddingInline: 100 * page, columnGap: 100 * page, gridTemplateColumns: columns, marginInline: "auto", maxWidth: 1506 }}
        >
          {showNav && (
            <aside className="relative" style={{ marginTop: -35 * scale }}>
              <CaseNav sections={SECTIONS} />
            </aside>
          )}

          <main className="min-w-0" ref={mainRef}>
            <Block bottom={918} id="reforma-overview" next={998} top={526}>
              <Metadata />
            </Block>
            <Block bottom={1109} next={1189} top={998}>
              <Pitch
                eyebrow="[ The Problem ]"
                title="With group fitness booming, classes are selling out and expanding in size, making 1:1 instructor feedback impossible and leaving students more prone to injury."
              />
            </Block>
            <Block bottom={1775} next={1855} top={1189}>
              <Picture alt="“Students want more opportunities for personalized form feedback. It’s the number one thing I’m hearing across the board.” Heather Anderson, founder of NYC’s #1 Pilates studio" h={586} src="problem-quote.webp" w={1046} />
            </Block>
            <Block bottom={2003} next={2083} top={1855}>
              <Pitch
                eyebrow="[ The Solution ]"
                title="Reforma is an AI personal trainer for boutique fitness, designed to provide form accuracy feedback through a form score. As a founding designer, I led the product design and strategy for the mobile app while redefining the brand’s visual identity."
              />
            </Block>
            <Block bottom={2468} next={2548} top={2083}>
              <Solution />
            </Block>
            <Block bottom={2873} next={2953} top={2548}>
              <Roles />
            </Block>

            <Block bottom={3075} id="reforma-research" next={3155} top={2953}>
              <Pitch
                body="The founder had a good idea of the features she wanted from an instructor’s perspective, but I wanted to ensure they’d satisfy a diverse range of users who’d encounter and use Reforma. I created distinct personas to understand the needs from each perspective."
                eyebrow="[ Research ]"
                title="Understanding the target audience: Who would use Reforma?"
              />
            </Block>
            <Block bottom={3578} next={3638} top={3155}>
              <PersonaStack />
            </Block>
            <Block bottom={3760} next={3840} top={3638}>
              <Pitch
                body="With a list of features in mind, I wanted to see how they’d work within a journey. We created a user journey map of the ideal experience a user would have with Reforma, and I created personas who would benefit from certain features throughout the process."
                eyebrow="[ Journey Map ]"
                title="Mapping features to the ideal user journey map"
              />
            </Block>
            <Block bottom={4309} next={4369} top={3840}>
              <JourneyMap />
            </Block>
            <Block bottom={4491} next={4528} top={4369}>
              <Pitch
                body="The user journey was significant for informing the information architecture of the app, so I used our findings thus far to create a full site map and ran this by the founder to ensure that it aligned with what she envisioned."
                eyebrow="[ Sitemap ]"
                title="Creating a comprehensive foundation for the app’s structure"
              />
            </Block>
            <Block bottom={5116} next={5196} top={4528}>
              <Sitemap />
            </Block>

            <Block bottom={5318} id="reforma-iterations" next={5398} top={5196}>
              <Pitch
                body="With the sitemap completed, we moved on to creating mid fidelity wireframes for the mobile app. I really wanted to get this right so that statistics were visible in a way that was easy to understand, feedback was simple to navigate, and the app encouraged an improvement mindset as a whole."
                eyebrow="[ Iterations ]"
                title="Designing the screens to surface the right statistics"
              />
            </Block>
            <Block bottom={6108} next={6188} top={5398}>
              <Iterations
                body="I made rough iterations and had the founder choose what she resonated with the most. We focused on surfacing relevant information in a hierarchy that didn’t immediately overwhelm users with data."
                page="home"
                title="/  Home"
              />
            </Block>
            <Block bottom={6898} next={6978} top={6188}>
              <Iterations
                body="This page acted as an archive of class and workout history where users can view their form progress. We prioritized simplicity with quick insights, making sure to keep cards consistent across screens."
                page="progress"
                title="/  Progress"
              />
            </Block>
            <Block bottom={7688} next={7768} top={6978}>
              <Iterations
                body="We wanted the explore page to be similar to other class booking services so that navigating the page would be a familiar experience for users, where they can explore studios that use Reforma’s technology"
                page="explore"
                title="/  Explore"
              />
            </Block>

            <Block bottom={7890} id="reforma-branding" next={7970} top={7768}>
              <Pitch
                body="The founder and I created a shared moodboard for visual inspiration, then I fleshed out a few typography and color combinations for the founder to choose from so that I could create a more formal style guide."
                eyebrow="[ Branding ]"
                title="Translating vibes into vision: What should Reforma look and feel like?"
              />
            </Block>
            <Block bottom={8516} next={8596} top={7970}>
              <Moodboard />
            </Block>
            <Block bottom={8638} next={8718} top={8596}>
              <SideBySide
                body="The moodboard shared a pattern of a distinct two-color palette with high contrast, which the founder preferred. We wanted the brand to feel neutral and calm, with colors that didn’t suggest good/bad status."
                title="Testing color pairings"
              />
            </Block>
            <Block bottom={9039} next={9119} top={8718}>
              <ColorPalette />
            </Block>
            <Block bottom={9161} next={9241} top={9119}>
              <SideBySide
                body="I knew that a simple and friendly sans was the best choice for the body copy, but the founder and I wanted the logotype to look dynamic. We settled for a font that literally moved forward and felt active and motivating."
                title="Creating font pairings"
              />
            </Block>
            <Block bottom={9509} next={9589} top={9241}>
              <Picture alt="Three logotype and tagline pairings: digital and friendly, dynamic and balanced (chosen), and dynamic and balanced" h={268} src="fonts.webp" w={1046} />
            </Block>

            <Block bottom={9711} next={9791} top={9589}>
              <Pitch
                body="With color and font pairings finalized, I created a brand style guide that would be applied to the UI we finalized previously. I made sure that text sizes were appropriate for legibility and the colors met WCAG accessibility standards."
                eyebrow="[ Design System ]"
                title="Implementing the branding to the screens"
              />
            </Block>
            <Block bottom={10322} next={10402} top={9791}>
              <Picture alt="Reforma's style guide: its colours, Druk Cond and Rethink Sans type, and type scale" h={531} src="design-system.webp" w={1046} />
            </Block>
            <Block bottom={10925} next={11004} top={10402}>
              <HiFi />
            </Block>

            <Block bottom={11115} id="reforma-final" next={11195} top={11004}>
              <Pitch
                eyebrow="[ Final Product ]"
                title="Reforma’s mobile app delivers scalable form feedback to fitness-forward users who are looking to improve, improving movement quality and reducing injury risk without wearables."
              />
            </Block>
            <Block bottom={12769} next={12849} top={11195}>
              <Showcase />
            </Block>
            <Block bottom={12959} next={13039} top={12849}>
              <Pitch
                eyebrow="[ Reflections ]"
                title="This was the beginning of my journey as a designer that knew how to be independent, a self-starter that could own up to decisions and take responsibility at the right moment."
              />
            </Block>
            <Block bottom={13465} next={13573} top={13039}>
              <Takeaways />
            </Block>
          </main>

          <Block bottom={13861} className="nest-wide" next={13994} top={13573}>
            <NextProject study={next} />
          </Block>
        </div>
      </ScaleProvider>
      <SiteFooter />
    </div>
  );
}
