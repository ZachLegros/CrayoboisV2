"use client";

import NextTopLoader from "nextjs-toploader";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <>
      <NextTopLoader color="#a8450a" height={3} showSpinner={false} shadow={false} />
      {children}
    </>
  );
}
