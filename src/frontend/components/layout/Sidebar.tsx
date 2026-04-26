"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  Boxes,
  BrainCircuit,
  Cpu,
  Database,
  GitBranch,
  Settings,
  ShieldCheck,
  Sparkles,
  Terminal,
} from "lucide-react";
import { cn } from "@/lib/cn";

type Item = {
  href: string;
  label: string;
  kbd?: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
};

const primary: Item[] = [
  { href: "/", label: "Agent", icon: Terminal, kbd: "1" },
  { href: "/rag", label: "RAG", icon: Database, kbd: "2" },
  { href: "/skills", label: "Skills", icon: Sparkles, kbd: "3" },
  { href: "/memory", label: "Memory", icon: BrainCircuit, kbd: "4" },
  { href: "/tools", label: "Tools", icon: Boxes, kbd: "5" },
  { href: "/subagents", label: "Subagents", icon: GitBranch, kbd: "6" },
];

const secondary: Item[] = [
  { href: "/security", label: "Security", icon: ShieldCheck },
  { href: "/runtime", label: "Runtime", icon: Cpu },
  { href: "/activity", label: "Activity", icon: Activity },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function Sidebar() {
  const pathname = usePathname();
  return (
    <aside className="w-[232px] shrink-0 bg-panel border-r border-hairline flex flex-col">
      <div className="h-12 flex items-center gap-sm px-gutter border-b border-hairline">
        <div className="size-6 rounded-md bg-primary" aria-hidden />
        <div className="flex flex-col leading-none">
          <span className="text-body-sm text-on-surface font-semibold tracking-tight">
            ai-agent
          </span>
          <span className="text-mono-label text-outline">v0.1 · local</span>
        </div>
      </div>

      <nav className="flex-1 overflow-auto py-gutter">
        <SectionLabel>Workbench</SectionLabel>
        <ul className="flex flex-col">
          {primary.map((item) => (
            <NavLink key={item.href} item={item} active={isActive(pathname, item.href)} />
          ))}
        </ul>

        <SectionLabel className="mt-md">System</SectionLabel>
        <ul className="flex flex-col">
          {secondary.map((item) => (
            <NavLink key={item.href} item={item} active={isActive(pathname, item.href)} />
          ))}
        </ul>
      </nav>

      <div className="border-t border-hairline px-gutter py-gutter flex items-center gap-sm">
        <span className="size-2 rounded-full bg-[#A4E8B5] animate-pulse-dot" aria-hidden />
        <span className="text-mono-label text-on-surface-variant">agent · ready</span>
        <span className="ml-auto text-mono-label text-outline">
          127.0.0.1
        </span>
      </div>
    </aside>
  );
}

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname.startsWith(href);
}

function SectionLabel({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "px-gutter py-1.5 text-mono-label uppercase text-outline",
        className,
      )}
    >
      {children}
    </div>
  );
}

function NavLink({ item, active }: { item: Item; active: boolean }) {
  const Icon = item.icon;
  return (
    <li className="relative">
      {active ? (
        <span
          aria-hidden
          className="absolute left-0 top-1 bottom-1 w-[2px] bg-accent"
        />
      ) : null}
      <Link
        href={item.href}
        className={cn(
          "mx-sm flex items-center gap-sm pl-sm pr-sm h-9 text-body-sm rounded-none",
          "text-on-surface-variant hover:bg-raised hover:text-on-surface transition-colors",
          active && "text-on-surface bg-raised",
        )}
      >
        <Icon size={14} className="shrink-0" />
        <span className="flex-1 truncate">{item.label}</span>
        {item.kbd ? (
          <span className="text-mono-label text-outline">⌘{item.kbd}</span>
        ) : null}
      </Link>
    </li>
  );
}
