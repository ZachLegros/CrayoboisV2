import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import * as React from "react";

import { cn } from "@/lib/utils";
import { Spinner } from "./spinner";

export const baseButtonClasses =
  "inline-flex items-center justify-center whitespace-nowrap rounded-full text-sm font-semibold transition-[background-color,color,border-color,transform,box-shadow] duration-200 ease-out active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50";

const buttonVariants = cva(baseButtonClasses, {
  variants: {
    variant: {
      default:
        "bg-primary text-primary-foreground shadow-[0_10px_24px_-14px_rgb(42_32_25/0.9)] hover:-translate-y-0.5 hover:bg-primary/90 hover:shadow-[0_16px_28px_-14px_rgb(42_32_25/0.8)] active:translate-y-0",
      cedar:
        "bg-ring text-white shadow-[0_10px_24px_-14px_rgb(168_69_10/0.95)] hover:-translate-y-0.5 hover:bg-ring/92 hover:shadow-[0_16px_28px_-14px_rgb(168_69_10/0.9)] active:translate-y-0",
      destructive:
        "bg-destructive text-destructive-foreground hover:bg-destructive/90",
      "destructive-faded":
        "bg-destructive-faded text-destructive-faded-foreground hover:bg-destructive-faded/90",
      outline:
        "border border-input bg-card/55 text-foreground backdrop-blur-sm hover:border-foreground hover:bg-card",
      secondary: "bg-secondary text-secondary-foreground hover:bg-secondary/75",
      ghost: "hover:bg-accent hover:text-accent-foreground",
      white:
        "bg-cream text-primary shadow-[0_12px_30px_-16px_rgb(0_0_0/0.8)] hover:-translate-y-0.5 hover:bg-white active:translate-y-0",
      link: "text-foreground underline decoration-ring decoration-2 underline-offset-4 hover:text-ring",
    },
    size: {
      default: "h-10 px-5 py-2",
      sm: "h-8 px-3.5 text-xs",
      lg: "h-13 px-7 text-base",
      icon: "h-10 w-10",
      "icon-sm": "h-8 w-8",
    },
  },
  defaultVariants: {
    variant: "default",
    size: "default",
  },
});

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  isLoading?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant,
      size,
      asChild = false,
      isLoading = false,
      children,
      ...props
    },
    ref,
  ) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      >
        {/* Slot accepts a single child */}
        {asChild ? (
          children
        ) : (
          <>
            {isLoading && <Spinner className="mr-2 h-5 w-5" />}
            {children}
          </>
        )}
      </Comp>
    );
  },
);
Button.displayName = "Button";

export { Button, buttonVariants };
