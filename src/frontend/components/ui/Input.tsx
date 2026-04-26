import * as React from "react";
import { cn } from "@/lib/cn";

export type InputProps = React.InputHTMLAttributes<HTMLInputElement>;

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, ...props }, ref) => {
    return (
      <input
        ref={ref}
        className={cn(
          "h-9 w-full bg-field text-body-sm text-on-surface",
          "border border-hairline px-sm rounded-none",
          "placeholder:text-outline placeholder:font-normal",
          "outline-none transition-colors",
          "focus:border-accent focus:ring-2 focus:ring-accent/20",
          "disabled:opacity-40",
          className,
        )}
        {...props}
      />
    );
  },
);
Input.displayName = "Input";

export type TextAreaProps = React.TextareaHTMLAttributes<HTMLTextAreaElement>;
export const TextArea = React.forwardRef<HTMLTextAreaElement, TextAreaProps>(
  ({ className, ...props }, ref) => {
    return (
      <textarea
        ref={ref}
        className={cn(
          "w-full bg-field text-body-sm text-on-surface",
          "border border-hairline p-sm rounded-none resize-none",
          "placeholder:text-outline",
          "outline-none transition-colors",
          "focus:border-accent focus:ring-2 focus:ring-accent/20",
          className,
        )}
        {...props}
      />
    );
  },
);
TextArea.displayName = "TextArea";
