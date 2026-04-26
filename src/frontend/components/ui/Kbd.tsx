import * as React from "react";
import { cn } from "@/lib/cn";

export function Kbd({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <kbd
      className={cn(
        "inline-flex items-center h-5 min-w-[20px] justify-center px-1 rounded-sm",
        "border border-hairline font-mono text-mono-label text-on-surface-variant bg-surface-container-low",
        className,
      )}
    >
      {children}
    </kbd>
  );
}
