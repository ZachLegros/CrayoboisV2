"use client";

import type { Hardware, Material } from "@prisma/client";
import { useTranslations } from "next-intl";
import { useEffect, useMemo, useRef, useState } from "react";
import ExpandImage from "@/components/ExpandImage";
import { useLocalPrice } from "@/components/LocalPrice";
import { getGrainUrl } from "@/components/pen/grain";
import { findPenModel, getFinish } from "@/components/pen/models";
import Pen from "@/components/pen/Pen";
import { Button } from "@/components/ui/button";
import { ToastAction } from "@/components/ui/toast";
import { useToast } from "@/components/ui/use-toast";
import { useRouter } from "@/i18n/navigation";
import { customProductFactory, generateProductName } from "@/lib/productUtils";
import { cn } from "@/lib/utils";
import { useCartStore } from "../cart/store";
import { groupByModel } from "./catalog";
import FinishPicker from "./finish-picker";
import ModelPicker from "./model-picker";
import WoodPicker from "./wood-picker";

type Tab = "wood" | "model";

export default function Bench(props: {
  materials: Material[];
  hardwares: Hardware[];
  initialMaterialId?: string;
  initialHardwareId?: string;
}) {
  const { materials, hardwares, initialMaterialId, initialHardwareId } = props;
  const t = useTranslations("customOrder");
  const { format } = useLocalPrice();
  const router = useRouter();
  const { toast } = useToast();
  const { cart } = useCartStore();
  const pickerRef = useRef<HTMLDivElement>(null);

  const [material, setMaterial] = useState(
    () => materials.find(({ id }) => id === initialMaterialId) ?? materials[0],
  );
  const [hardware, setHardware] = useState(
    () => hardwares.find(({ id }) => id === initialHardwareId) ?? hardwares[0],
  );
  // Someone who comes from the home page has already picked a wood
  const [tab, setTab] = useState<Tab>(
    initialMaterialId === material.id ? "model" : "wood",
  );
  const [isPhotoOpen, setIsPhotoOpen] = useState(false);

  const models = useMemo(() => groupByModel(hardwares), [hardwares]);
  const finishes = models.find(({ name }) => name === hardware.name)?.finishes ?? [];
  const name = generateProductName(material, hardware);
  const price = format(material.price + hardware.price);

  // Keep the pen in the address, so that it can be shared or reloaded
  useEffect(() => {
    const params = new URLSearchParams({ wood: material.id, model: hardware.id });
    window.history.replaceState(null, "", `?${params}`);
  }, [material, hardware]);

  const openTab = (next: Tab) => {
    setTab(next);
    // Back to the top of the list, which the bench would otherwise cover
    const picker = pickerRef.current;
    if (picker && picker.getBoundingClientRect().top < 0)
      picker.scrollIntoView({ block: "start" });
  };

  const addToCart = () => {
    cart.addItem(customProductFactory(material, hardware));
    toast({
      title: t("addedToCart", { name }),
      action: (
        <ToastAction altText={t("goToCart")} onClick={() => router.push("/cart")}>
          {t("goToCart")}
        </ToastAction>
      ),
    });
  };

  const tabs = [
    { id: "wood" as const, label: t("wood"), value: material.name },
    { id: "model" as const, label: t("model"), value: hardware.name },
  ];

  return (
    <>
      <div className="sticky top-16 z-30 border-b bg-background">
        <section className="shell">
          <h1 className="sr-only">{t("title")}</h1>
          <div className="mx-auto max-w-5xl pt-2 short:max-w-2xl">
            <Pen
              grain={getGrainUrl(material.image)}
              model={findPenModel(hardware.name)}
              finish={getFinish(hardware.color)}
              label={t("previewLabel", { name })}
            />
          </div>

          <div className="flex items-center justify-between gap-6 py-3 lg:py-4">
            <FinishPicker
              finishes={finishes}
              selectedId={hardware.id}
              onSelect={setHardware}
              showName
            />
            <p className="hidden max-w-xs text-sm text-muted-foreground xl:block">
              {t("previewNote")}{" "}
              <button
                type="button"
                className="underline decoration-ring underline-offset-4 hover:text-foreground"
                onClick={() => setIsPhotoOpen(true)}
              >
                {t("seePhoto")}
              </button>
            </p>
            <div className="hidden items-center gap-5 md:flex">
              <Price material={material} hardware={hardware} total={price} />
              <Button size="lg" onClick={addToCart}>
                {t("addToCart")}
              </Button>
            </div>
            <button
              type="button"
              className="text-right text-sm underline decoration-ring underline-offset-4 xl:hidden"
              onClick={() => setIsPhotoOpen(true)}
            >
              {t("seePhoto")}
            </button>
          </div>

          <div role="tablist" className="-mb-px flex gap-6 lg:gap-10">
            {tabs.map(({ id, label, value }) => (
              <button
                key={id}
                type="button"
                role="tab"
                id={`tab-${id}`}
                aria-selected={tab === id}
                aria-controls="picker"
                onClick={() => openTab(id)}
                className={cn(
                  "min-w-0 flex-1 border-b-3 pb-2.5 text-left md:flex-none md:pr-8",
                  tab === id
                    ? "border-ring"
                    : "border-transparent text-muted-foreground hover:text-foreground",
                )}
              >
                <span className="block text-sm">{label}</span>
                <span className="block truncate font-display text-base font-medium lg:text-lg">
                  {value}
                </span>
              </button>
            ))}
          </div>
        </section>
      </div>

      <div
        ref={pickerRef}
        id="picker"
        role="tabpanel"
        aria-labelledby={`tab-${tab}`}
        className="shell scroll-mt-96 py-6 pb-32 md:pb-16 lg:py-8"
      >
        {tab === "wood" ? (
          <WoodPicker
            materials={materials}
            selectedId={material.id}
            onSelect={setMaterial}
          />
        ) : (
          <ModelPicker
            models={models}
            grain={getGrainUrl(material.image)}
            selected={hardware}
            onSelect={setHardware}
          />
        )}
      </div>

      {/* Within reach of the thumb on phones */}
      <div className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-4 border-t bg-background px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:hidden">
        <Price material={material} hardware={hardware} total={price} />
        <Button size="lg" onClick={addToCart}>
          {t("addToCart")}
        </Button>
      </div>

      <ExpandImage
        isOpen={isPhotoOpen}
        onOpenChange={setIsPhotoOpen}
        src={hardware.image}
        alt={`${hardware.name} ${hardware.color}`}
      />
    </>
  );
}

function Price(props: { material: Material; hardware: Hardware; total: string }) {
  const { material, hardware, total } = props;
  const { format } = useLocalPrice();
  return (
    <p className="text-left leading-tight md:text-right">
      <span className="block text-xl font-semibold tabular-nums">{total}</span>
      <span className="text-sm text-muted-foreground tabular-nums">
        {format(material.price)} + {format(hardware.price)}
      </span>
    </p>
  );
}
