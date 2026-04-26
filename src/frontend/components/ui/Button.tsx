import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cn } from "@/lib/cn";

type Variant = "primary" | "secondary" | "ghost" | "danger";
type Size = "sm" | "md";

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: Size;
  asChild?: boolean;
};

const variantClass: Record<Variant, string> = {
  primary:
    "bg-primary text-on-primary border border-[#555A64] hover:bg-[#474B55] active:bg-[#30333A]",
  secondary:
    "bg-surface-container-low text-on-surface border border-hairline hover:bg-raised hover:border-hairline-strong",
  ghost:
    "bg-transparent text-on-surface-variant border border-transparent hover:bg-raised hover:text-on-surface",
  danger:
    "bg-error-container/30 text-error border border-error/40 hover:bg-error-container/60",
};

const sizeClass: Record<Size, string> = {
  sm: "h-8 px-3 text-body-xs",
  md: "h-9 px-gutter text-body-sm",
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = "secondary",
      size = "md",
      asChild,
      type = "button",
      ...props
    },
    ref,
  ) => {
    const Comp: React.ElementType = asChild ? Slot : "button";
    return (
      <Comp
        ref={ref}
        type={asChild ? undefined : type}
        className={cn(
          "inline-flex items-center justify-center gap-sm rounded-none font-medium tracking-normal",
          "transition-colors duration-150 outline-none",
          "focus-visible:ring-2 focus-visible:ring-accent-soft/25 focus-visible:border-accent-soft",
          "disabled:opacity-40 disabled:pointer-events-none select-none",
          variantClass[variant],
          sizeClass[size],
          className,
        )}
        {...props}
      />
    );
  },
);
Button.displayName = "Button";
