import { getTranslations } from "next-intl/server";
import { Spinner } from "@/components/ui/spinner";

export default async function Loading() {
  const t = await getTranslations("admin");
  return (
    <div
      className="flex flex-auto flex-col items-center justify-center gap-3 py-16 text-muted-foreground"
      role="status"
      aria-live="polite"
    >
      <Spinner className="size-8 text-ring" />
      <p className="text-sm font-medium">{t("loading")}</p>
    </div>
  );
}
