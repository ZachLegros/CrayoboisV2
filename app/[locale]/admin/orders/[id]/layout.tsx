"use client";

import type { ReactNode } from "react";

export default function Layout(props: { children: ReactNode }) {
  const { children } = props;
  return <div className="flex min-w-0 flex-auto flex-col gap-6">{children}</div>;
}
