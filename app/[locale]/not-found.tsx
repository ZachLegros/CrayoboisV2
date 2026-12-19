import { getTranslations } from "next-intl/server";
import { LuArrowLeft, LuPencilRuler } from "react-icons/lu";
import { LatheRings } from "@/components/LatheRings";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";

export default async function NotFound() {
  const t = await getTranslations("notFound");

  return (
    <section className="shell relative isolate flex flex-auto flex-col items-center justify-center overflow-hidden py-24 text-center lg:py-32">
      <LatheRings className="absolute top-1/2 left-1/2 -z-10 size-[42rem] max-w-[140vw] -translate-x-1/2 -translate-y-1/2 text-ring/25" />
      <p className="kicker">{t("kicker")}</p>
      <p
        aria-hidden="true"
        className="mt-4 font-display text-[clamp(5rem,14vw,10rem)] leading-[0.9] font-medium tracking-[-0.04em] text-foreground/90"
      >
        404
      </p>
      <h1 className="mt-4 max-w-2xl font-display text-[clamp(1.8rem,3.4vw,2.75rem)] leading-tight font-medium tracking-[-0.02em]">
        {t("title")}
      </h1>
      <p className="mt-4 max-w-md text-lg text-muted-foreground">{t("text")}</p>
      <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
        <Button size="lg" variant="cedar" asChild>
          <Link href="/custom-order">
            <LuPencilRuler className="mr-2 size-4" />
            {t("custom")}
          </Link>
        </Button>
        <Button size="lg" variant="outline" asChild>
          <Link href="/">
            <LuArrowLeft className="mr-2 size-4" />
            {t("home")}
          </Link>
        </Button>
      </div>
    </section>
  );
}
