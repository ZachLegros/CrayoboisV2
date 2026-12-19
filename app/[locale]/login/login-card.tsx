"use client";

import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { FaGoogle } from "react-icons/fa";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { authClient } from "@/lib/auth-client";

export default function LoginCard() {
  const t = useTranslations("login");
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
    <div className="shell py-12 lg:py-20">
      <h1 className="font-display text-4xl font-medium tracking-[-0.02em] lg:text-6xl">
        {t("title")}
      </h1>
      <p className="mt-4 max-w-prose text-lg">{t("description")}</p>
      <Button size="lg" className="mt-8" onClick={signIn} disabled={isLoading}>
        {isLoading ? (
          <Spinner className="mr-3 size-5" />
        ) : (
          <FaGoogle className="mr-3" />
        )}
        {t("googleButton")}
      </Button>
      {hasError && (
        <p role="alert" className="mt-4 font-semibold text-destructive">
          {t("error")}
        </p>
      )}
      <p className="mt-6 text-muted-foreground">{t("optional")}</p>
    </div>
  );
}
