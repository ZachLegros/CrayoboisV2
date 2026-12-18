"use client";

import { Portal } from "@radix-ui/react-portal";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export default function FloatingBar(props: {
  children: ReactNode;
  className?: string;
}) {
  const { className, children } = props;

  return (
    <Portal>
      <div
        className={cn(
          "flex w-full items-end fixed bottom-0 left-0 z-50 h-28 bg-linear-to-t from-background pointer-events-none",
          className,
        )}
      >
        {children}
      </div>
    </Portal>
  );
}
