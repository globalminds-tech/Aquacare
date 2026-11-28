"use client";

import * as React from "react";
import { Timer } from "lucide-react";

export function CountdownTimer({ endsAt }: { endsAt: string }) {
  const [remaining, setRemaining] = React.useState<string>("");

  React.useEffect(() => {
    const target = new Date(endsAt).getTime();
    const update = () => {
      const diff = target - Date.now();
      if (diff <= 0) {
        setRemaining("Ends soon");
        return;
      }
      const d = Math.floor(diff / 86400000);
      const h = Math.floor((diff % 86400000) / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      setRemaining(`${d}d ${String(h).padStart(2, "0")}h ${String(m).padStart(2, "0")}m ${String(s).padStart(2, "0")}s`);
    };
    update();
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, [endsAt]);

  if (!remaining) return null;

  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-destructive/10 border border-destructive/25 px-3 py-1 text-xs font-bold font-mono text-destructive">
      <Timer className="size-3.5" />
      Ends in {remaining}
    </span>
  );
}
