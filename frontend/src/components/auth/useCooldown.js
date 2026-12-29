// Bilang ng segundo bago puwedeng mag-resend ng code. start() ang nagsisimula ng countdown.
import { useEffect, useState } from "react";

export function useCooldown(seconds = 60) {
  const [left, setLeft] = useState(0);

  useEffect(() => {
    if (left <= 0) return undefined;
    const timer = setTimeout(() => setLeft(left - 1), 1000);
    return () => clearTimeout(timer);
  }, [left]);

  return [left, () => setLeft(seconds)];
}
