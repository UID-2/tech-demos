import { useEffect, useState } from "react";

export function useAnimationClock(): number {
  const [now, setNow] = useState(() => performance.now());

  useEffect(() => {
    let frame = 0;
    const loop = (t: number) => {
      setNow(t);
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, []);

  return now;
}

export function tickFromMs(ms: number): number {
  return Math.floor((ms / 1000) * 30);
}
