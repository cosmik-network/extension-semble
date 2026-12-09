import { Tooltip } from "@mantine/core";
import { useEffect, useState } from "react";
import type { Stroke } from "../../hooks/usePageStrokes";
import { textRects } from "../../lib/textIndex";
import classes from "./AnnotationRail.module.css";

interface Tick {
  id: string;
  isMine: boolean;
  count: number;
  /** Where the stroke starts and ends along the page's height, 0 to 1 */
  fraction: number;
  endFraction: number;
}

const label = (count: number) =>
  `${count} ${count === 1 ? "annotation" : "annotations"}`;

const pageHeight = () => Math.max(document.documentElement.scrollHeight, 1);

/** Where each stroke sits along the page's height. */
function measureTicks(strokes: Stroke[]): Tick[] {
  const height = pageHeight();
  return strokes.flatMap((stroke): Tick[] => {
    const rects = textRects(stroke.range);
    const first = rects[0];
    const last = rects.at(-1);
    if (!first || !last) return [];
    return [
      {
        id: stroke.group.id,
        isMine: stroke.group.isMine,
        count: stroke.group.count,
        fraction: (first.top + window.scrollY) / height,
        endFraction: (last.bottom + window.scrollY) / height,
      },
    ];
  });
}

/** The part of the page on screen, 0 to 1. */
function measureView() {
  const height = pageHeight();
  return {
    top: window.scrollY / height,
    end: (window.scrollY + window.innerHeight) / height,
  };
}

/**
 * A map of the page's annotations along its right edge, like the reader's
 * rail: ticks on screen show full size and the rest recede, so it tracks
 * your place without drawing a scrollbar thumb. A tick jumps to its stroke.
 */
export function AnnotationRail(props: {
  strokes: Stroke[];
  onSelect: (id: string) => void;
}) {
  const [ticks, setTicks] = useState(() => measureTicks(props.strokes));
  const [view, setView] = useState(measureView);

  // Strokes move only when the page lays out again, not as it scrolls
  useEffect(() => {
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        setTicks(measureTicks(props.strokes));
        setView(measureView());
      });
    };
    update();
    window.addEventListener("resize", update);
    // Content loading in moves the strokes and grows the page
    const observer = new ResizeObserver(update);
    if (document.body) observer.observe(document.body);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", update);
      observer.disconnect();
    };
  }, [props.strokes]);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => setView(measureView()));
    };
    window.addEventListener("scroll", update, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", update);
    };
  }, []);

  if (ticks.length === 0) return null;

  return (
    <nav className={classes.rail} aria-label="Annotations on this page">
      {ticks.map((tick) => {
        const inView = tick.endFraction > view.top && tick.fraction < view.end;
        return (
          <Tooltip
            key={tick.id}
            label={label(tick.count)}
            position="left"
            withArrow
            openDelay={80}
            withinPortal={false}
          >
            <button
              type="button"
              className={`${classes.tick} ${tick.isMine ? classes.mine : classes.others}`}
              data-in-view={inView || undefined}
              style={{ top: `${Math.min(tick.fraction, 0.995) * 100}%` }}
              aria-label={`Go to ${label(tick.count)}`}
              onClick={() => props.onSelect(tick.id)}
            />
          </Tooltip>
        );
      })}
    </nav>
  );
}
