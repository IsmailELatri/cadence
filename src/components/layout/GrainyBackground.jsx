// styles-kit: Grainy gradients START
import React, { useEffect, useRef } from "react";

/** Fixed, decorative blurred colour blobs with film grain behind the glass cards. */
export default function GrainyBackground() {
  const ref = useRef(null);
  useEffect(() => {
    const sync = () => ref.current?.classList.toggle("is-paused", document.hidden);
    document.addEventListener("visibilitychange", sync);
    return () => document.removeEventListener("visibilitychange", sync);
  }, []);
  return (
    <div ref={ref} className="bg-grainy" aria-hidden="true">
      <span className="blob b1" /><span className="blob b2" /><span className="blob b3" /><span className="blob b4" />
    </div>
  );
}
// styles-kit: Grainy gradients END
