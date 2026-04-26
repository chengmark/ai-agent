"use client";

import * as React from "react";
import * as SwitchPrimitive from "@radix-ui/react-switch";
import { cn } from "@/lib/cn";

export const Switch = React.forwardRef<
  React.ElementRef<typeof SwitchPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof SwitchPrimitive.Root>
>(({ className, ...props }, ref) => (
  <SwitchPrimitive.Root
    ref={ref}
    className={cn(
      "inline-flex h-5 w-9 shrink-0 items-center border border-hairline bg-field",
      "transition-colors outline-none rounded-full",
      "focus-visible:ring-2 focus-visible:ring-accent/30",
      "data-[state=checked]:bg-accent data-[state=checked]:border-accent",
      className,
    )}
    {...props}
  >
    <SwitchPrimitive.Thumb
      className={cn(
        "pointer-events-none block h-3.5 w-3.5 rounded-full bg-outline transition-transform",
        "translate-x-0.5 data-[state=checked]:translate-x-[18px] data-[state=checked]:bg-white",
      )}
    />
  </SwitchPrimitive.Root>
));
Switch.displayName = "Switch";
