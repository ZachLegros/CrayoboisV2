import type { Hardware } from "@prisma/client";
import { useTranslations } from "next-intl";
import LocalPrice from "@/components/LocalPrice";
import { Link } from "@/i18n/navigation";
import { groupByModel } from "../custom-order/catalog";

// The real hardware, photographed on a finished pen
export default function ModelList(props: { hardwares: Hardware[] }) {
  const t = useTranslations("home");
  const models = groupByModel(props.hardwares);

  return (
    <section className="bg-card py-16 lg:py-24">
      <div className="shell">
        <h2 className="font-display text-3xl font-medium leading-tight lg:text-4xl">
          {t("modelsTitle", { count: models.length })}
        </h2>
        <p className="mt-3 max-w-prose text-lg">{t("modelsText")}</p>
        <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-4 lg:mt-10 lg:grid-cols-7">
          {models.map(({ name, finishes }) => (
            <li key={name}>
              <Link
                href={`/custom-order?model=${finishes[0].id}`}
                className="group block"
              >
                <span className="block rounded-sm bg-white p-2">
                  {/* biome-ignore lint/performance/noImgElement: already small, and cached forever */}
                  <img
                    src={finishes[0].image}
                    alt=""
                    width={256}
                    height={256}
                    loading="lazy"
                    className="aspect-square w-full object-contain"
                  />
                </span>
                <span className="mt-3 block font-semibold leading-snug decoration-ring decoration-2 underline-offset-4 group-hover:underline">
                  {name}
                </span>
                <span className="block text-sm text-muted-foreground">
                  {finishes.map(({ color }) => color).join(", ")}
                </span>
                <span className="block text-sm text-muted-foreground tabular-nums">
                  <LocalPrice
                    amount={Math.min(...finishes.map(({ price }) => price))}
                  />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
