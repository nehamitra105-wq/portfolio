import { useEffect, useLayoutEffect, useState, type ReactNode } from "react";
import ABTest from "../components/nest/ABTest";
import MicroInteractions from "../components/nest/MicroInteractions";
import Moodboard, { MOODBOARD_HEIGHT } from "../components/nest/Moodboard";
import { FeatureRows, FINALS, TEASERS } from "../components/nest/NestFeatures";
import NestNav from "../components/nest/NestNav";
import {
  DesignSystemPreview,
  KeyScreenScroll,
  LoFis,
  NextProject,
  SHUFFLES,
  SPEC_BULLETS,
  Shuffle,
  UseCase,
  VisualTraits,
} from "../components/nest/NestComponents";
import { Art, COLUMN_W, COLUMN_X, Fit, Frame, Pitch, Plate, ScaleProvider, SideBySide, copy, useScale, useWidth, type Rect } from "../components/nest/flow";
import Reveal from "../components/Reveal";
import SiteFooter from "../components/SiteFooter";
import { caseStudyBySlug } from "../site/caseStudies";
import { MICRO_SCALE } from "../site/nestLayout";

// Figma's "slow" curve over its 1.25s, slower than the home page's 900ms.
const FADE_MS = 1250;
// The banner (1466 x 471 at 20, 20 in the 1506 frame) keeps Figma's shape,
// scaling with the window's width like the rest of the page's graphics.
const BANNER = { x: 20, w: 1466, h: 471, radius: 40 };

const flow = (name: string) => `/assets/nest/flow/${name}.webp`;

// A block of the page, anchored to the Figma frame: `top`/`bottom` are its
// content's box in the frame and `next` where the following block starts. At
// the page's scale it takes exactly Figma's room, so every block lands where
// Figma has it; only when its text needs more room (a narrow window) does it
// push the rest down, keeping Figma's gap below it. Fades in on screen.
function Block({ top, bottom, next, id, children, className = "" }: { top: number; bottom: number; next: number; id?: string; children: ReactNode; className?: string }) {
  const scale = useScale();
  return (
    <section className={`flex flex-col ${className}`} id={id} style={{ minHeight: (next - top) * scale }}>
      <Reveal duration={FADE_MS}>{children}</Reveal>
      <div className="shrink-0" style={{ height: (next - bottom) * scale }} />
    </section>
  );
}

// A slice of the rendered page with live parts on top.
function Band({ rect, children }: { rect: Rect; children?: ReactNode }) {
  return (
    <Fit clip rect={rect}>
      <Plate from={rect[1]} to={rect[1] + rect[3]} />
      {children}
    </Fit>
  );
}

// "metadata block": title, headline, then role, date, team and skills.
function Metadata() {
  const column = (x: number, values: number[]) => (
    <div className="flex flex-col">
      <p className="opacity-50">{copy(1239, x).text}</p>
      <div className="mt-[17px] flex flex-col gap-[17px]">
        {values.map((y) => (
          <p key={y}>{copy(y, x).text}</p>
        ))}
      </div>
    </div>
  );
  // Figma's columns, narrowing with the page; the skills keep their width.
  return (
    <div className="nm text-black">
      <p className="type-label">{copy(1042).text}</p>
      <p className="mt-[7px] type-title" style={{ maxWidth: 902 }}>
        {copy(1078).text}
      </p>
      <div className="mt-[35px] grid grid-cols-[minmax(0,336fr)_minmax(0,252fr)_minmax(0,277fr)_minmax(max-content,179fr)] gap-x-[16px] type-subtitle">
        {column(362, [1280])}
        {column(698.33, [1280])}
        {column(949.67, [1280])}
        {column(1227, [1280, 1321, 1362, 1403])}
      </div>
    </div>
  );
}

// "my roles": the role badge beside the two roles.
function Roles() {
  const scale = useScale();
  return (
    <div className="grid items-center" style={{ gridTemplateColumns: `${379 * scale}px minmax(0, 625px)` }}>
      <img alt="" className="block" src={flow("role-badge")} style={{ marginLeft: 40 * scale, width: 242 * scale }} />
      <div className="nm flex w-full flex-col text-black">
        <p className="type-subtitle">{copy(4455).text}</p>
        <p className="mt-[44px] type-section">{copy(4523).text}</p>
        <p className="mt-[8px] type-body">{copy(4567).text}</p>
        <p className="mt-[40px] type-section">{copy(4646).text}</p>
        <p className="mt-[8px] type-body">{copy(4690).text}</p>
      </div>
    </div>
  );
}

// "constraints": the physical specs dial and the constraints thermostat, each
// with its label and list, side by side in Figma's columns.
function Specs() {
  const scale = useScale();
  const label = "nm text-center type-label text-black";
  const gap = { marginTop: 40 * scale };
  const list = { marginTop: 48 * scale };
  return (
    <div className="grid" style={{ gridTemplateColumns: `repeat(2, ${401 * scale}px)`, columnGap: 80 * scale, marginLeft: 81 * scale }}>
      <div className="flex flex-col items-center">
        <Fit center rect={[473.3, 5078.1, 341, 313]}>
          <Art rect={[473.3, 5078.1, 341, 313]} src={flow("specs-physical")} />
        </Fit>
        <p className={label} style={gap}>
          {copy(5431).text}
        </p>
        <div className="flex flex-col gap-[29px]" style={list}>
          {SPEC_BULLETS.map((bullet) => (
            <div className="relative pl-[30.5px]" key={bullet.icon}>
              <img
                alt=""
                className="absolute block max-w-none"
                src={`/assets/nest/specs/${bullet.icon}.svg`}
                style={{ left: bullet.iconLeft ?? 0, top: bullet.iconTop, width: bullet.w, height: bullet.h }}
              />
              <p className="nm type-body text-black">{bullet.text}</p>
            </div>
          ))}
        </div>
      </div>
      <div className="flex flex-col items-center">
        <Fit center rect={[970.5, 5081, 308, 308]}>
          <Art rect={[970.5, 5081, 308, 308]} src={flow("specs-constraints")} />
          <KeyScreenScroll style={{ left: 1024, top: 5135, width: 200, height: 200, clipPath: "circle(98.9px)" }} />
        </Fit>
        <p className={label} style={gap}>
          {copy(5429).text}
        </p>
        <div className="nm flex max-w-[283px] flex-col gap-[30px] type-body text-black" style={list}>
          {[5506, 5555, 5623].map((y) => (
            <p key={y}>{copy(y).text}</p>
          ))}
        </div>
      </div>
    </div>
  );
}

// "visual traits anim", drawn at the page's scale like the other graphics.
// The rows slide in from the sides, so the block is cut off a short way past
// its edges, where white fades make them appear to fade in rather than come
// in from the window's edges. The fades sit outside the pattern, so the pills
// at rest are never covered.
const TRAITS_FADE = 72;
function Traits() {
  const scale = useScale();
  const fade = (side: "left" | "right") => ({
    left: side === "left" ? COLUMN_X - TRAITS_FADE : COLUMN_X + 1024,
    top: 6514 - 4,
    width: TRAITS_FADE,
    height: 174 + 8,
    background: `linear-gradient(to ${side === "left" ? "right" : "left"}, #fff, rgb(255 255 255 / 0))`,
  });
  return (
    <div style={{ marginInline: -TRAITS_FADE * scale }}>
      <Fit clip rect={[COLUMN_X - TRAITS_FADE, 6514 - 4, 1024 + TRAITS_FADE * 2, 174 + 8]}>
        <VisualTraits style={{ left: COLUMN_X, top: 6514 }} />
        <div className="pointer-events-none absolute" style={fade("left")} />
        <div className="pointer-events-none absolute" style={fade("right")} />
      </Fit>
    </div>
  );
}

// An iteration graphic (previous iterations and the final screen) with its
// notes and labels in true-size text over the scaled picture. While the
// picture is drawn near its Figma size the notes sit beside their arrows as
// in Figma. Smaller, they no longer fit, so the graphic switches to a version
// without the notes' arrows and the notes go too.
const NOTES_OVER = 0.75;
function Iterations({ rect, notes, labels, plain }: { rect: Rect; notes: number[]; labels: number; plain: string }) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const scale = Math.min(1, width / rect[2]);
  const over = scale >= NOTES_OVER;
  const at = (x: number, y: number) => ({ left: (x - rect[0]) * scale, top: (y - rect[1]) * scale });
  return (
    <div className="relative w-full" ref={ref}>
      {width > 0 && (
        <>
          <Frame clip rect={rect} scale={scale}>
            {over ? <Plate from={rect[1]} to={rect[1] + rect[3]} /> : <Art rect={rect} src={flow(`iterations-${plain}`)} />}
          </Frame>
          {over &&
            notes.map((y) => {
              const note = copy(y);
              const left = note.x < 700;
              // Notes left of the phones keep their right edge; those right of
              // them keep their left edge, so they never run into a phone.
              const noteWidth = left ? Math.min(note.w, (note.x + note.w - 362) * scale) : Math.min(note.w, (1122 - note.x) * scale);
              const pos = at(left ? note.x + note.w : note.x, note.y);
              return (
                <p className="nm absolute type-caption text-black" key={y} style={{ top: pos.top, left: left ? pos.left - noteWidth : pos.left, width: noteWidth }}>
                  {note.text}
                </p>
              );
            })}
          {[508, 1140].map((x) => {
            const label = copy(labels, x);
            const pos = at(label.x + label.w / 2, label.y);
            return (
              <p className="nm absolute type-subtitle whitespace-nowrap text-black uppercase" key={x} style={{ ...pos, translate: "-50% 0" }}>
                {label.text}
              </p>
            );
          })}
        </>
      )}
    </div>
  );
}

// "stats": three impact figures with their icons.
function Stats() {
  const scale = useScale();
  const stats = [
    { icon: "stat-1", w: 215, h: 216, x: 409 },
    { icon: "stat-2", w: 246, h: 210, x: 751 },
    { icon: "stat-3", w: 154.5, h: 215, x: 1093 },
  ];
  return (
    <div className="grid grid-cols-3" style={{ marginLeft: 47 * scale, maxWidth: 950 * scale, columnGap: 48 * scale }}>
      {stats.map((stat) => (
        <div className="nm flex flex-col items-center text-center text-black" key={stat.icon}>
          <div className="flex w-full items-start justify-center" style={{ height: 254 * scale }}>
            <img alt="" className="block h-auto" src={flow(stat.icon)} style={{ width: stat.w * scale }} />
          </div>
          <p className="type-section">{copy(17298, stat.x).text}</p>
          <p className="mt-[8px] type-subtitle">{copy(17345, stat.x).text}</p>
        </div>
      ))}
    </div>
  );
}

// "takeaway block": the group polaroid beside the two takeaways.
function Takeaways() {
  const scale = useScale();
  return (
    <div className="grid items-center" style={{ marginLeft: 12 * scale, gridTemplateColumns: `${364 * scale}px minmax(0, 593px)`, columnGap: 41 * scale }}>
      <img alt="" className="block" src={flow("polaroid")} style={{ width: 364 * scale }} />
      <div className="nm flex flex-col text-black">
        <p className="type-section">{copy(17709).text}</p>
        <p className="mt-[8px] type-body">{copy(17753).text}</p>
        <p className="mt-[40px] type-section">{copy(17850).text}</p>
        <p className="mt-[8px] type-body">{copy(17894).text}</p>
      </div>
    </div>
  );
}

// "nest case study": a banner, then the case study in a column
// beside the sticky section menu, then the next project and the footer.
export default function Nest() {
  const next = caseStudyBySlug("reforma")!;
  const [mainRef, mainWidth] = useWidth<HTMLElement>();
  // 100px of every 1506 of the window's width (inside the scrollbar).
  const [pageWidth, setPageWidth] = useState(() => document.documentElement.clientWidth);
  useEffect(() => {
    const update = () => setPageWidth(document.documentElement.clientWidth);
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);
  // The Figma frame's spacing at this width: 100 of every 1506 from the window
  // edge to the menu, from the menu to the column, and right of the column.
  // The menu keeps its 162px (its text never shrinks); the column takes the
  // rest, up to 1044. Narrow windows drop the menu.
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
          alt=""
          className="block w-full select-none bg-[#f7f7f7]"
          draggable={false}
          src="/assets/nest/hero-banner.webp"
          style={{ aspectRatio: `${BANNER.w} / ${BANNER.h}`, borderRadius: BANNER.radius * page }}
        />
      </Reveal>

      <ScaleProvider value={scale}>
      {/* The banner's 20px padding less 5: the metadata starts 35 below the
          banner, as in Figma. */}
      <div
        className="nest-flow justify-center"
        style={{ paddingTop: Math.max(0, 35 * scale - BANNER.x * page), paddingInline: 100 * page, columnGap: 100 * page, gridTemplateColumns: columns, marginInline: "auto", maxWidth: 1506 }}
      >
        {showNav && (
          <aside className="relative" style={{ marginTop: -35 * scale }}>
            <NestNav />
          </aside>
        )}

        <main className="min-w-0" ref={mainRef}>
          <Block top={1042} bottom={1434} next={1474} id="nest-overview">
            <Metadata />
          </Block>
          <Block top={1474} bottom={1622} next={1660}>
            <Pitch eyebrow={1474} title={1511} />
          </Block>
          <Block top={1660} bottom={4360} next={4413}>
            <FeatureRows features={TEASERS} name="teaser" rect={[COLUMN_X, 1660, 1044, 2700]} />
          </Block>
          <Block top={4413} bottom={4770} next={4838}>
            <Roles />
          </Block>

          <Block top={4838} bottom={5001} next={5078} id="nest-challenge">
            <Pitch eyebrow={4838} title={4875} />
          </Block>
          <Block top={5078} bottom={5661} next={5761}>
            <Specs />
          </Block>

          <Block top={5761} bottom={5883} next={5983} id="nest-concept">
            <Pitch body={5845} eyebrow={5761} title={5798} />
          </Block>
          <Block top={5983} bottom={6272} next={6372}>
            <Fit rect={[COLUMN_X, 5983, 1044, 289]}>
              <Moodboard style={{ left: 362, top: 5983 + 144.5 - MOODBOARD_HEIGHT / 2 }} />
            </Fit>
          </Block>
          <Block top={6372} bottom={6414} next={6514}>
            <SideBySide body={6374} title={6372} />
          </Block>
          <Block top={6514} bottom={6688} next={6788}>
            <Traits />
          </Block>
          <Block top={6788} bottom={6830} next={6914}>
            <SideBySide body={6790} title={6788} />
          </Block>
          <Block top={6914} bottom={7288} next={7359}>
            <Band rect={[COLUMN_X, 6914, 1044, 374]}>
              <Shuffle frames={SHUFFLES.ps1} radius="11px" style={{ left: 466, top: 7006, width: 87, height: 190 }} />
              <Shuffle frames={SHUFFLES.ts1} radius="50%" style={{ left: 566, top: 7066, width: 71, height: 71 }} />
              <Shuffle frames={SHUFFLES.ps3} radius="11px" style={{ left: 1113, top: 7006, width: 87, height: 190 }} />
              <Shuffle frames={SHUFFLES.ts3} radius="50%" style={{ left: 1214, top: 7066, width: 71, height: 71 }} />
            </Band>
          </Block>
          <Block top={7359} bottom={7480} next={7560}>
            <Pitch body={7442} eyebrow={7359} title={7395} />
          </Block>
          <Block top={7560} bottom={8157} next={8237}>
            <Band rect={[COLUMN_X, 7560, 1044, 597]}>
              <UseCase style={{ left: 362, top: 7560 }} />
            </Band>
          </Block>

          <Block top={8237} bottom={8358} next={8458} id="nest-design">
            <Pitch body={8320} eyebrow={8237} title={8273} />
          </Block>
          <Block top={8458} bottom={8855} next={8934}>
            <Band rect={[COLUMN_X, 8458, 1044, 397]}>
              <LoFis style={{ left: 362, top: 8458 }} />
            </Band>
          </Block>
          <Block top={8934} bottom={9055} next={9101}>
            <Pitch body={9017} eyebrow={8934} title={8970} />
          </Block>
          <Block top={9101} bottom={9584} next={9664}>
            <Band rect={[COLUMN_X, 9101, 1044, 483]}>
              <ABTest style={{ left: 362, top: 9101 }} />
            </Band>
          </Block>
          <Block top={9664} bottom={9785} next={9865}>
            <Pitch body={9747} eyebrow={9664} title={9700} />
          </Block>
          <Block top={9865} bottom={9907} next={9974}>
            <SideBySide body={9867} title={9865} />
          </Block>
          <Block top={9974} bottom={10505} next={10585}>
            <Iterations plain="home" labels={10481} notes={[10134, 10164, 10315, 10353]} rect={[COLUMN_X, 9974, 1044, 531]} />
          </Block>
          <Block top={10585} bottom={10627} next={10694}>
            <SideBySide body={10587} title={10585} />
          </Block>
          <Block top={10694} bottom={11225} next={11305}>
            <Iterations plain="leaderboard" labels={11201} notes={[10825, 10877, 10988, 10989]} rect={[COLUMN_X, 10694, 1044, 531]} />
          </Block>
          <Block top={11305} bottom={11347} next={11414}>
            <SideBySide body={11307} title={11305} />
          </Block>
          <Block top={11414} bottom={11945} next={12060}>
            <Iterations plain="profile" labels={11921} notes={[11551, 11600, 11658, 11668]} rect={[COLUMN_X, 11414, 1044, 531]} />
          </Block>
          <Block top={12060} bottom={12102} next={12182}>
            <SideBySide body={12062} title={12060} />
          </Block>
          <Block top={12182} bottom={12801} next={12881}>
            <Fit rect={[COLUMN_X, 12182, 1044, 619 * MICRO_SCALE]}>
              <MicroInteractions style={{ left: 362, top: 12182 }} />
            </Fit>
          </Block>

          <Block top={12881} bottom={13002} next={13082} id="nest-system">
            <Pitch body={12964} eyebrow={12881} title={12917} />
          </Block>
          <Block top={13082} bottom={13715} next={13795}>
            <Fit rect={[COLUMN_X, 13082, 1044, 633]}>
              <DesignSystemPreview style={{ left: 362, top: 13082 }} />
            </Fit>
          </Block>

          <Block top={13795} bottom={13916} next={13916} id="nest-final">
            <Pitch body={13878} eyebrow={13795} title={13831} />
          </Block>
          <Block top={13916} bottom={16790} next={16854}>
            <FeatureRows features={FINALS} name="final" rect={[COLUMN_X, 13916, 1044, 2874]} />
          </Block>
          <Block top={16854} bottom={16964} next={17044}>
            <Pitch eyebrow={16854} title={16890} />
          </Block>
          <Block top={17044} bottom={17369} next={17452}>
            <Stats />
          </Block>
          <Block top={17452} bottom={17562} next={17622}>
            <Pitch eyebrow={17452} title={17488} />
          </Block>
          <Block top={17622} bottom={18041} next={18105}>
            <Takeaways />
          </Block>
        </main>

        <Block top={18105} bottom={18393} next={18526} className="nest-wide">
          <NextProject study={next} />
        </Block>
      </div>
      </ScaleProvider>
      <SiteFooter />
    </div>
  );
}
