"use client";

import type { Material } from "@prisma/client";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useLocalPrice } from "@/components/LocalPrice";
import { getGrainUrl } from "@/components/pen/grain";
import { findPenModel } from "@/components/pen/models";
import Pen from "@/components/pen/Pen";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import WoodRack from "./wood-rack";

export type Wood = Pick<Material, "id" | "name" | "origin" | "price" | "image">;

const model = findPenModel("cigar");

export default function Hero(props: { woods: Wood[] }) {
  const { woods } = props;
  const t = useTranslations("home");
  const { format } = useLocalPrice();
  const [index, setIndex] = useState(Math.floor(woods.length * 0.24));
  // The opening animation must not play again once the visitor picks a wood
  const [isOpening, setIsOpening] = useState(true);
  const wood = woods.at(index);

  return (
    <section className="flex min-h-[calc(100svh-4rem)] flex-col">
      <div className="shell grid gap-x-12 gap-y-4 pt-6 lg:grid-cols-12 lg:items-end lg:pt-10">
        <h1 className="whitespace-pre-line font-display text-[clamp(2.4rem,min(6.2vw,10.5svh),5.75rem)] font-medium leading-[0.98] tracking-[-0.03em] lg:col-span-8">
          {t("title")}
        </h1>
        <p className="max-w-md text-lg leading-snug lg:col-span-4 lg:pb-2">
          {t("intro", { count: woods.length })}
        </p>
      </div>

      {wood && (
        <>
          <div className="my-auto overflow-hidden py-6">
            {/* Larger than the screen on phones, so that the grain stays visible */}
            <div className="ml-4 w-[155vw] sm:mx-auto sm:w-[94vw] sm:max-w-[100rem]">
              <Pen
                grain={getGrainUrl(wood.image)}
                model={model}
                finish="gold"
                turned={isOpening}
                label={t("penLabel", { wood: wood.name })}
              />
            </div>
          </div>

          <div className="shell flex flex-wrap items-center justify-between gap-x-8 gap-y-4 pb-5">
            <div className="min-h-14">
              <p className="font-display text-xl font-medium lg:text-2xl">
                {wood.name}
              </p>
              <p className="text-muted-foreground">
                {wood.origin !== "Inconnu" && `${wood.origin}, `}
                {t("woodPrice", { price: format(wood.price) })}
              </p>
            </div>
            <Button size="lg" className="w-full sm:w-auto" asChild>
              <Link href={`/custom-order?wood=${wood.id}`}>{t("makePen")}</Link>
            </Button>
          </div>

          <WoodRack
            woods={woods}
            index={index}
            onChange={(next) => {
              setIsOpening(false);
              setIndex(next);
            }}
          />
        </>
      )}
    </section>
  );
}
