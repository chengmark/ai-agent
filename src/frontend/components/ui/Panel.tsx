import * as React from "react";
import { cn } from "@/lib/cn";

export function Panel({
  children,
  className,
  tone = "panel",
}: {
  children: React.ReactNode;
  className?: string;
  tone?: "panel" | "base" | "raised";
}) {
  const bg =
    tone === "base" ? "bg-base" : tone === "raised" ? "bg-raised" : "bg-panel";
  return (
    <section
      className={cn(
        "flex flex-col border border-hairline rounded-md",
        bg,
        className,
      )}
    >
      {children}
    </section>
  );
}

export function PanelHeader({
  title,
  subtitle,
  right,
  className,
}: {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  right?: React.ReactNode;
  className?: string;
}) {
  return (
    <header
      className={cn(
        "flex items-center justify-between min-h-10 px-gutter border-b border-hairline",
        "shrink-0",
        className,
      )}
    >
      <div className="flex items-baseline gap-sm min-w-0">
        <h2 className="text-h2 text-on-surface font-semibold truncate">
          {title}
        </h2>
        {subtitle ? (
          <span className="text-mono-label text-outline truncate">
            {subtitle}
          </span>
        ) : null}
      </div>
      {right ? <div className="flex items-center gap-sm">{right}</div> : null}
    </header>
  );
}

export function PanelBody({
  children,
  className,
  padded = true,
}: {
  children: React.ReactNode;
  className?: string;
  padded?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex-1 min-h-0 overflow-auto",
        padded && "p-md",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function PanelFooter({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <footer
      className={cn(
        "min-h-10 px-gutter border-t border-hairline flex items-center gap-sm shrink-0",
        className,
      )}
    >
      {children}
    </footer>
  );
}
