import type { ReactNode } from "react";

export default function Layout(props: { children: ReactNode }) {
  return (
    <div className="shell flex flex-auto flex-col py-8 lg:py-12">
      {props.children}
    </div>
  );
}
