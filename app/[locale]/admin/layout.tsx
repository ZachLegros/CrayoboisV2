import type { ReactNode } from "react";
import { requireAdmin } from "@/lib/auth";
import SidePanel from "./side-panel";

export default async function Layout(props: { children: ReactNode }) {
  const { children } = props;
  // Pages still check this themselves: a layout is not always rendered again
  await requireAdmin();

  return (
    <div className="shell grid min-h-[calc(100dvh-4rem)] flex-auto grid-cols-1 gap-8 py-6 md:grid-cols-admin-panel">
      <SidePanel className="hidden md:flex" />
      <div className="flex min-w-0 flex-auto">{children}</div>
    </div>
  );
}
