import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import WorkshopVideo from "./workshop-video";

export default function Hero() {
  const t = useTranslations("home");

  return (
    <section className="shell grid items-center gap-x-14 gap-y-8 pt-6 pb-16 lg:grid-cols-2 lg:py-16">
      <div>
        <h1 className="whitespace-pre-line font-display text-[clamp(2.4rem,4.3vw,4rem)] font-medium leading-[1.02] tracking-[-0.03em]">
          {t("title")}
        </h1>
        <p className="mt-5 max-w-md text-lg leading-snug lg:mt-7">{t("intro")}</p>
        <div className="mt-7 flex flex-wrap gap-3 lg:mt-9">
          <Button size="lg" asChild>
            <Link href="/custom-order">{t("makePen")}</Link>
          </Button>
          <Button size="lg" variant="outline" asChild>
            <Link href="/products">{t("readyLink")}</Link>
          </Button>
        </div>
      </div>
      <WorkshopVideo />
    </section>
  );
}
