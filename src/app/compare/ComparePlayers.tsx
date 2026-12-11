"use client";

import { useRef } from "react";

type Side = { url: string | null; label: string };

// Two players next to each other, with one button that starts both from the beginning
export default function ComparePlayers({ left, right }: { left: Side; right: Side }) {
  const leftRef = useRef<HTMLVideoElement>(null);
  const rightRef = useRef<HTMLVideoElement>(null);

  function playBoth() {
    for (const v of [leftRef.current, rightRef.current]) {
      if (!v) continue;
      v.currentTime = 0;
      v.play();
    }
  }

  return (
    <>
      <div className="compare-grid">
        {[
          { side: left, ref: leftRef, tag: "Before" },
          { side: right, ref: rightRef, tag: "Latest" },
        ].map(({ side, ref, tag }) => (
          <figure key={tag} className="compare-cell">
            {side.url ? (
              <video ref={ref} controls playsInline muted src={side.url} />
            ) : (
              <p className="error">This video couldn&apos;t be loaded.</p>
            )}
            <figcaption>
              <strong>{tag}</strong> {side.label}
            </figcaption>
          </figure>
        ))}
      </div>
      <button type="button" className="primary play-both" onClick={playBoth}>
        Play both from the start
      </button>
    </>
  );
}
