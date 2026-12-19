"use client";

import { useTranslations } from "next-intl";
import { useEffect } from "react";
import { LuRotateCcw } from "react-icons/lu";
import { LatheRings } from "@/components/LatheRings";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useTranslations("errorPage");

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <section className="shell relative isolate flex flex-auto flex-col items-center justify-center overflow-hidden py-24 text-center lg:py-32">
      <LatheRings className="absolute top-1/2 left-1/2 -z-10 size-[38rem] max-w-[140vw] -translate-x-1/2 -translate-y-1/2 text-ring/20" />
      <p className="kicker">{t("kicker")}</p>
      <h1 className="mt-4 max-w-2xl font-display text-[clamp(2rem,4vw,3.25rem)] leading-tight font-medium tracking-[-0.02em]">
        {t("title")}
      </h1>
      <p className="mt-4 max-w-md text-lg text-muted-foreground">{t("text")}</p>
      <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
        <Button size="lg" variant="cedar" onClick={reset}>
          <LuRotateCcw className="mr-2 size-4" />
          {t("retry")}
        </Button>
        <Button size="lg" variant="outline" asChild>
          <Link href="/">{t("home")}</Link>
        </Button>
      </div>
    </section>
  );
}
