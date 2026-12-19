import type { ReactNode } from "react";

export default function Layout(props: { children: ReactNode }) {
  return (
    <div className="shell flex flex-auto flex-col py-10 lg:py-16">
      {props.children}
    </div>
  );
}
