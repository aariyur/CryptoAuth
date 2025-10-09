import { ReactNode } from "react";
import { clsx } from "clsx";

export default function Card({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={clsx("rounded-2xl border border-neutral-200/60 dark:border-neutral-800/80 bg-white/60 dark:bg-neutral-950/50 shadow-card", className)}>
      <div className="p-6">{children}</div>
    </div>
  );
}