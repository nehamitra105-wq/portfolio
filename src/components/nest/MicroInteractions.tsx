import { useEffect, useRef, type CSSProperties } from "react";
import { MICRO_SCALE } from "../../site/nestLayout";

// "micro interactions" (896 x 619): the three prototype recordings, each in its
// card. The grid is drawn at the Figma's size and scaled up to the 1044-wide
// content column. Each video loops on its own as soon as it ends.
// The room-pref and drag clips are exported at 2x, like the slider, from the
// desktop frames that own their Figma timelines ("room pref delete" 1683:4639,
// "drag to see preferences" 1686:5433); the scaled mobile copies export the
// arm's motion wrongly. Corners can come out black, so they are drawn 1px
// bigger all round (`bleed`) and the card's rounding clips them away.
const VIDEOS = [
  { name: "temp-slider", left: 0, top: 0, width: 510, height: 242, radius: 20, bleed: 0 },
  { name: "room-pref-delete", left: 0, top: 282, width: 510, height: 337, radius: 20, bleed: 1 },
  { name: "drag-to-see-preferences", left: 550, top: 0, width: 346, height: 619, radius: 22, bleed: 1 },
];

function LoopingVideo({ name, bleed, style }: { name: string; bleed: number; style: CSSProperties }) {
  const ref = useRef<HTMLVideoElement>(null);

  // Play only while on screen.
  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    // Never any sound.
    video.muted = true;
    video.defaultMuted = true;
    video.volume = 0;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) video.play().catch(() => {});
      else video.pause();
    });
    observer.observe(video);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="absolute overflow-hidden bg-[#fafafa]" style={style}>
      <video
        className="absolute block max-w-none object-fill"
        loop
        muted
        playsInline
        preload="auto"
        ref={ref}
        src={`/assets/nest/micro/${name}.mp4`}
        style={{ inset: -bleed, width: `calc(100% + ${2 * bleed}px)`, height: `calc(100% + ${2 * bleed}px)` }}
      />
    </div>
  );
}

// `scale` sizes the grid (the mobile page draws it 354 wide).
export default function MicroInteractions({ style, scale = MICRO_SCALE }: { style?: CSSProperties; scale?: number }) {
  return (
    <div className="absolute" style={{ ...style, width: 896 * scale, height: 619 * scale }}>
      <div className="absolute top-0 left-0 h-[619px] w-[896px] origin-top-left" style={{ scale }}>
        {VIDEOS.map(({ name, left, top, width, height, radius, bleed }) => (
          <LoopingVideo bleed={bleed} key={name} name={name} style={{ left, top, width, height, borderRadius: radius }} />
        ))}
      </div>
    </div>
  );
}
