"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

type RevealTag = "div" | "section" | "li" | "span" | "article" | "header" | "figure";

// Scroll-driven entrance. Content is visible by default (SSR, no JS, reduced
// motion); after mount the observer hides it until it enters the viewport and
// then adds .is-visible. `data-reveal` is only set once armed on the client, so
// the HTML never ships hidden content.
export default function Reveal(props: {
  children: React.ReactNode;
  className?: string;
  // Delay in ms, useful to stagger a list
  delay?: number;
  // Distance travelled, in rem. 0 gives a plain fade.
  y?: number;
  as?: RevealTag;
}) {
  const { children, className, delay = 0, y = 1.6, as = "div" } = props;
  const ref = useRef<HTMLElement | null>(null);
  const [armed, setArmed] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setVisible(true);
      return;
    }
    setArmed(true);
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const Tag = as as React.ElementType;
  const hidden = armed && !visible;

  return (
    <Tag
      ref={ref}
      data-reveal={hidden ? "" : undefined}
      className={cn(visible && "is-visible", className)}
      style={
        {
          "--reveal-delay": `${delay}ms`,
          "--reveal-y": `${y}rem`,
        } as React.CSSProperties
      }
    >
      {children}
    </Tag>
  );
}
