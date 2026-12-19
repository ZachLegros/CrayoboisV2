"use client";

import type { ReactNode } from "react";
import { LuArrowLeft } from "react-icons/lu";
import { Link } from "@/i18n/navigation";

// Shared header for the detail pages: back link, kicker and the entity name
export default function DetailHeader(props: {
  kicker: string;
  backHref: string;
  backLabel: string;
  title: string;
  actions?: ReactNode;
}) {
  const { kicker, backHref, backLabel, title, actions } = props;
  return (
    <header className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href={backHref}
          className="inline-flex h-10 items-center gap-1.5 rounded-full pr-4 pl-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
        >
          <LuArrowLeft className="size-4" aria-hidden="true" />
          {backLabel}
        </Link>
        {actions}
      </div>
      <div className="flex min-w-0 flex-col gap-2">
        <span className="kicker">{kicker}</span>
        <h1 className="font-display text-3xl font-medium tracking-[-0.025em] break-words lg:text-4xl">
          {title}
        </h1>
      </div>
    </header>
  );
}
