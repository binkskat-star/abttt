import { cva, type VariantProps } from "class-variance-authority";
import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

const buttonVariants = cva(
  "inline-flex touch-manipulation items-center justify-center gap-2 font-medium transition-[transform,background-color,opacity,border-color] duration-150 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:pointer-events-none disabled:opacity-40 active:scale-95",
  {
    variants: {
      variant: {
        primary: "bg-accent text-accent-fg",
        ghost: "border border-border bg-surface text-fg",
        quiet: "bg-surface-2 text-fg",
        ok: "border border-ok bg-transparent text-ok",
      },
      size: {
        md: "h-12 rounded-md px-4 text-sm",
        lg: "h-12 w-full rounded-lg px-4 text-sm",
        icon: "size-12 rounded-full",
      },
    },
    defaultVariants: { variant: "ghost", size: "md" },
  },
);

type Props = ButtonHTMLAttributes<HTMLButtonElement> & VariantProps<typeof buttonVariants>;

export function Button({ className, variant, size, type = "button", ...props }: Props) {
  return <button type={type} className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}
