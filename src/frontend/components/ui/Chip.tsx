import * as React from "react";
import { cn } from "@/lib/cn";

type Tone = "default" | "accent" | "success" | "warn" | "danger" | "muted";

const tones: Record<Tone, string> = {
  default: "bg-raised text-on-surface-variant",
  accent: "bg-[#242830] text-secondary border border-[#4A505B]",
  success: "bg-[#10271A] text-[#A4E8B5] border border-[#2D6B3D]",
  warn: "bg-[#2A230E] text-[#EAD08E] border border-[#6E5A24]",
  danger: "bg-error-container/35 text-error border border-error/30",
  muted: "bg-surface-container-low text-outline border border-hairline",
};

export function Chip({
  children,
  tone = "default",
  className,
}: {
  children: React.ReactNode;
  tone?: Tone;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 px-2 h-5 rounded-full",
        "text-mono-label uppercase",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
