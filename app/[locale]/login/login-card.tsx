"use client";

import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { FaGoogle } from "react-icons/fa";
import { LuCircleAlert, LuPenLine, LuShieldCheck } from "react-icons/lu";
import { LatheRings } from "@/components/LatheRings";
import Logo from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { authClient } from "@/lib/auth-client";

export default function LoginCard() {
  const t = useTranslations("login");
  const tFooter = useTranslations("footer");
  const locale = useLocale();
  const [isLoading, setIsLoading] = useState(false);
  const [hasError, setHasError] = useState(false);

  const signIn = async () => {
    setIsLoading(true);
    setHasError(false);
    const { error } = await authClient.signIn.social({
      provider: "google",
      callbackURL: `/${locale}/orders`,
      errorCallbackURL: `/${locale}/login`,
    });
    if (error) {
      setHasError(true);
      setIsLoading(false);
    }
  };

  return (
    <div className="shell flex flex-auto items-center py-12 lg:py-20">
      <div className="panel mx-auto grid w-full max-w-5xl overflow-hidden rounded-[2rem] lg:grid-cols-[1.05fr_1fr]">
        {/* Visual side: the workshop, in walnut */}
        <aside className="relative isolate flex flex-col justify-between gap-10 overflow-hidden bg-walnut px-7 py-9 text-walnut-foreground sm:px-10 sm:py-11">
          <div className="texture-grain pointer-events-none absolute inset-0 -z-10 opacity-[0.08] mix-blend-screen" />
          <LatheRings className="pointer-events-none absolute -top-28 -right-28 -z-10 size-[26rem] text-amber/30" />
          <LatheRings className="pointer-events-none absolute -bottom-36 -left-24 -z-10 size-[22rem] text-amber/15" />
          <Logo className="[&_svg]:text-walnut-foreground" />
          <div>
            <p className="max-w-sm font-display text-[clamp(1.6rem,2.6vw,2.25rem)] leading-[1.12] font-medium tracking-[-0.02em]">
              {tFooter("tagline")}
            </p>
            <ul className="mt-7 flex flex-col gap-3.5">
              <li className="flex items-start gap-3 text-[0.95rem] leading-relaxed text-walnut-foreground/80">
                <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-walnut-foreground/10 text-amber">
                  <LuPenLine className="size-3.5" />
                </span>
                {t("perks1")}
              </li>
              <li className="flex items-start gap-3 text-[0.95rem] leading-relaxed text-walnut-foreground/80">
                <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-walnut-foreground/10 text-amber">
                  <LuShieldCheck className="size-3.5" />
                </span>
                {t("perks2")}
              </li>
            </ul>
          </div>
          <p className="text-xs text-walnut-foreground/60">{tFooter("madeIn")}</p>
        </aside>

        {/* Sign-in side, on cream */}
        <div className="flex flex-col justify-center px-6 py-10 sm:px-10 sm:py-14 lg:px-12">
          <p className="kicker">{t("kicker")}</p>
          <h1 className="mt-3 font-display text-4xl leading-[1.05] font-medium tracking-[-0.025em] lg:text-5xl">
            {t("title")}
          </h1>
          <p className="mt-4 max-w-sm text-lg leading-relaxed text-muted-foreground">
            {t("description")}
          </p>

          <Button
            size="lg"
            variant="outline"
            className="mt-8 h-14 w-full gap-3 bg-card text-base shadow-[0_12px_26px_-20px_rgb(56_36_16/0.7)] hover:border-ring/50"
            onClick={signIn}
            disabled={isLoading}
          >
            {isLoading ? (
              <Spinner className="size-5" />
            ) : (
              <span className="flex size-7 items-center justify-center rounded-full bg-secondary">
                <FaGoogle className="size-3.5" />
              </span>
            )}
            {t("googleButton")}
          </Button>

          {hasError && (
            <p
              role="alert"
              className="mt-4 flex items-start gap-2 rounded-2xl border border-destructive/25 bg-destructive-faded px-4 py-3 text-sm font-semibold text-destructive-faded-foreground"
            >
              <LuCircleAlert className="mt-0.5 size-4 shrink-0" />
              {t("error")}
            </p>
          )}

          <p className="mt-6 border-t border-border/70 pt-5 text-sm leading-relaxed text-muted-foreground">
            {t("optional")}
          </p>
        </div>
      </div>
    </div>
  );
}
