"use client";

import type { Material } from "@prisma/client";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useLocalPrice } from "@/components/LocalPrice";
import { Link } from "@/i18n/navigation";

export type Wood = Pick<Material, "id" | "name" | "origin" | "price" | "image">;

// Every wood as it was photographed. The photos are only 256 pixels wide, so they
// are kept small enough to stay sharp on high density screens.
export default function WoodTray(props: { woods: Wood[] }) {
  const { woods } = props;
  const t = useTranslations("home");
  const { format } = useLocalPrice();
  const [wood, setWood] = useState<Wood | null>(null);

  return (
    <section className="shell py-16 lg:py-24">
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-3">
        <h2 className="font-display text-3xl font-medium leading-tight lg:text-4xl">
          {t("woodsTitle", { count: woods.length })}
        </h2>
        {/* Screen readers get the same details from each link */}
        <p
          aria-hidden
          className="hidden min-h-6 text-lg [@media(hover:hover)]:block"
        >
          {wood ? (
            <>
              <span className="font-semibold">{wood.name}</span>
              {wood.origin !== "Inconnu" && `, ${wood.origin}`}
              <span className="ml-3 tabular-nums">{format(wood.price)}</span>
            </>
          ) : (
            <span className="text-muted-foreground">{t("woodsHint")}</span>
          )}
        </p>
      </div>
      <ul
        className="mt-8 grid grid-cols-[repeat(auto-fill,minmax(5rem,1fr))] gap-1.5 lg:grid-cols-[repeat(auto-fill,minmax(6rem,1fr))] lg:gap-2"
        onPointerLeave={() => setWood(null)}
      >
        {woods.map((item) => (
          <li key={item.id}>
            <Link
              href={`/custom-order?wood=${item.id}`}
              aria-label={`${item.name}, ${format(item.price)}`}
              onPointerEnter={() => setWood(item)}
              onFocus={() => setWood(item)}
              className="block overflow-hidden rounded-sm bg-white p-1 ring-ring hover:ring-3"
            >
              {/* biome-ignore lint/performance/noImgElement: already small, and cached forever */}
              <img
                src={item.image}
                alt=""
                width={256}
                height={256}
                loading="lazy"
                className="aspect-square w-full object-contain"
              />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
