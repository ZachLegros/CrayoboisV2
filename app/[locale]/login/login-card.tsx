"use client";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { authClient } from "@/lib/auth-client";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { FaGoogle } from "react-icons/fa";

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
    <Card className="animate-in p-5 dark:bg-background border w-[400px] flex flex-col gap-6">
      <div>
        <h3 className="font-semibold text-2xl text-center mb-3">{t("title")}</h3>
        <p>{t("description")}</p>
      </div>
      <Button
        onClick={signIn}
        isLoading={isLoading}
        disabled={isLoading}
        className="w-full font-medium"
      >
        <FaGoogle className="mr-2" />
        {t("googleButton")}
      </Button>
      <p className="text-sm text-center text-foreground/60">{t("optional")}</p>
      {hasError && (
        <p className="text-sm text-center font-medium text-red-500">{t("error")}</p>
      )}
    </Card>
  );
}
