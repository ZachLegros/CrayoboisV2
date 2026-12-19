"use client";

import { useLocale } from "next-intl";
import { useTransition } from "react";
import { Button } from "@/components/ui/button";
import { usePathname, useRouter } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";

const languageNames: Record<string, string> = {
  fr: "Français",
  en: "English",
};

// There are only two languages, so a click goes straight to the other one
export function LanguageToggle(props: { className?: string }) {
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const [isPending, startTransition] = useTransition();
  const other = routing.locales.find((item) => item !== locale) ?? locale;

  return (
    <Button
      variant="ghost"
      size="sm"
      className={props.className}
      disabled={isPending}
      lang={other}
      onClick={() =>
        startTransition(() =>
          // Keep the query: it holds the pen being made
          router.replace(`${pathname}${window.location.search}`, { locale: other }),
        )
      }
    >
      <span className="font-semibold tracking-wide uppercase">
        {other === "en" ? "EN" : "FR"}
      </span>
      <span className="sr-only">{languageNames[other]}</span>
    </Button>
  );
}
