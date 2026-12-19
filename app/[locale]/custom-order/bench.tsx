"use client";

import type { Hardware, Material } from "@prisma/client";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  LuCamera,
  LuHand,
  LuPenTool,
  LuShoppingBag,
  LuTreeDeciduous,
} from "react-icons/lu";
import ExpandImage from "@/components/ExpandImage";
import { LatheRings } from "@/components/LatheRings";
import { useLocalPrice } from "@/components/LocalPrice";
import { getGrainUrl } from "@/components/pen/grain";
import PenStage from "@/components/three/PenStage";
import { Button } from "@/components/ui/button";
import { ToastAction } from "@/components/ui/toast";
import { useToast } from "@/components/ui/use-toast";
import { useRouter } from "@/i18n/navigation";
import { catalogName, customProductName } from "@/lib/catalog-names";
import { useMediaQuery } from "@/lib/hooks";
import { customProductFactory } from "@/lib/productUtils";
import { cn } from "@/lib/utils";
import { useCartStore } from "../cart/store";
import { groupByModel } from "./catalog";
import FinishPicker from "./finish-picker";
import ModelPicker from "./model-picker";
import WoodPicker from "./wood-picker";

type Tab = "wood" | "model";

const studioClass =
  "relative overflow-hidden rounded-[1.5rem] border border-border/60 bg-[radial-gradient(90%_95%_at_50%_42%,#fffdf7_0%,rgba(251,246,236,0.85)_46%,rgba(233,220,201,0.92)_100%)] shadow-[inset_0_1px_0_rgb(255_255_255/0.8)]";

export default function Bench(props: {
  materials: Material[];
  hardwares: Hardware[];
  initialMaterialId?: string;
  initialHardwareId?: string;
}) {
  const { materials, hardwares, initialMaterialId, initialHardwareId } = props;
  const t = useTranslations("customOrder");
  const locale = useLocale();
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
  // Someone who comes from the home page has already picked a wood: show the models
  const [tab, setTab] = useState<Tab>(() =>
    materials.some(({ id }) => id === initialMaterialId) ? "model" : "wood",
  );
  const [isPhotoOpen, setIsPhotoOpen] = useState(false);
  // The mobile and desktop tablists both stay mounted (no layout shift), so
  // each gets its own id prefix and the panel points at the visible one.
  const isDesktop = useMediaQuery("(min-width: 1024px)");
  const panelLabelId = `${isDesktop ? "desk" : "mob"}-tab-${tab}`;

  const models = useMemo(() => groupByModel(hardwares), [hardwares]);
  const finishes = models.find(({ name }) => name === hardware.name)?.finishes ?? [];
  const name = customProductName(material, hardware, locale);
  const grain = getGrainUrl(material.image);
  const price = format(material.price + hardware.price);
  const breakdown = t("woodPlusHardware", {
    wood: format(material.price),
    hardware: format(hardware.price),
  });

  // Keep the pen in the address, so that it can be shared or reloaded
  useEffect(() => {
    const params = new URLSearchParams({ wood: material.id, model: hardware.id });
    window.history.replaceState(null, "", `?${params}`);
  }, [material, hardware]);

  const openTab = (next: Tab) => {
    setTab(next);
    // Back to the top of the list, which the sticky bench would otherwise cover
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
    {
      id: "wood" as const,
      label: t("wood"),
      value: catalogName(material.name, locale),
    },
    {
      id: "model" as const,
      label: t("model"),
      value: catalogName(hardware.name, locale),
    },
  ];

  const seePhoto = (
    <button
      type="button"
      onClick={() => setIsPhotoOpen(true)}
      className="inline-flex items-center gap-1.5 text-sm font-semibold text-ring underline decoration-ring/50 decoration-2 underline-offset-4 transition-colors hover:text-foreground hover:decoration-foreground"
    >
      <LuCamera aria-hidden className="size-4" />
      {t("seePhoto")}
    </button>
  );

  return (
    <>
      <h1 className="sr-only">{t("title")}</h1>

      {/* Phones and tablets: compact preview and step switcher, always in view */}
      <div className="sticky top-16 z-30 border-b border-border/70 bg-background/92 shadow-[0_14px_28px_-26px_rgb(56_36_16/0.6)] backdrop-blur-xl lg:hidden">
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-2 px-4 pt-2 pb-2.5 sm:px-6">
          <div className={studioClass}>
            <LatheRings className="absolute top-1/2 left-1/2 h-[360%] w-auto -translate-x-1/2 -translate-y-1/2 animate-spin-slow text-amber/50" />
            <PenStage
              grain={grain}
              hardware={hardware}
              spinKey={material.id}
              interactive={false}
              autoRotate
              mode="svg"
              label={t("previewLabel", { name })}
              className="relative h-[82px] w-full"
            />
            <div className="relative flex items-center justify-between gap-3 border-t border-border/50 bg-cream/80 px-3 py-1.5 backdrop-blur-sm">
              <span className="min-w-0 truncate text-[0.8125rem] font-semibold">
                {name}
              </span>
              <span className="shrink-0 text-sm font-semibold tabular-nums">
                {price}
              </span>
            </div>
          </div>
          <TabList
            tabs={tabs}
            tab={tab}
            onSelect={openTab}
            idPrefix="mob"
            panelId="picker"
          />
        </div>
      </div>

      <div className="shell pt-5 pb-28 lg:pt-7 lg:pb-20">
        <div className="grid items-start gap-8 lg:grid-cols-12 lg:gap-8 xl:gap-10">
          {/* Desktop: the bench, held in view while the pickers scroll */}
          <section
            aria-label={t("summaryTitle")}
            className="hidden lg:col-span-5 lg:block"
          >
            <div className="lg:sticky lg:top-[4.75rem]">
              <div className="panel rounded-[2rem] p-3">
                <div className={studioClass}>
                  <div
                    aria-hidden
                    className="texture-grain pointer-events-none absolute inset-0 opacity-20 mix-blend-multiply"
                  />
                  <LatheRings className="pointer-events-none absolute top-1/2 left-1/2 h-[185%] w-auto -translate-x-1/2 -translate-y-1/2 animate-spin-slow text-amber/55" />
                  <PenStage
                    grain={grain}
                    hardware={hardware}
                    spinKey={material.id}
                    interactive
                    autoRotate
                    mode="auto"
                    label={t("previewLabel", { name })}
                    className="relative h-[300px] w-full short:h-[232px] xl:h-[340px]"
                  />
                  <p className="pointer-events-none absolute inset-x-0 bottom-3 hidden justify-center pointer-fine:flex">
                    <span className="inline-flex animate-fade-in items-center gap-1.5 rounded-full border border-border/60 bg-cream/85 px-3 py-1 text-xs font-medium text-muted-foreground shadow-[0_10px_20px_-16px_rgb(56_36_16/0.5)] backdrop-blur-sm">
                      <LuHand aria-hidden className="size-3.5 text-ring" />
                      {t("rotateHint")}
                    </span>
                  </p>
                </div>

                <div className="px-2 pt-4 pb-1.5">
                  <p className="kicker">{t("kicker")}</p>
                  <h2 className="mt-1.5 font-display text-[1.65rem] leading-[1.08] font-medium tracking-[-0.02em]">
                    {name}
                  </h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                    {t("subtitle")}
                  </p>

                  <div className="mt-3.5 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-border/60 pt-3">
                    <span className="text-[11px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
                      {t("finishStep")}
                    </span>
                    <FinishPicker
                      finishes={finishes}
                      selectedId={hardware.id}
                      onSelect={setHardware}
                      showName
                    />
                  </div>

                  <div className="mt-3 flex items-end justify-between gap-4 border-t border-border/60 pt-3.5">
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                        {t("total")}
                      </p>
                      <p className="mt-1 font-display text-[2rem] leading-none font-medium tracking-[-0.02em] tabular-nums">
                        {price}
                      </p>
                    </div>
                    <p className="pb-0.5 text-right text-[0.8125rem] leading-snug text-muted-foreground tabular-nums">
                      {breakdown}
                    </p>
                  </div>

                  <Button
                    variant="cedar"
                    size="lg"
                    className="mt-4 h-13 w-full gap-2 text-base"
                    onClick={addToCart}
                  >
                    <LuShoppingBag aria-hidden className="size-[18px]" />
                    {t("addToCart")}
                  </Button>

                  <div className="mt-3.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-border/60 pt-3">
                    <p className="max-w-[17rem] text-xs leading-relaxed text-muted-foreground">
                      {t("previewNote")}
                    </p>
                    {seePhoto}
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Desktop: step switcher and picker */}
          <section className="min-w-0 lg:col-span-7">
            {/* Floating pill that covers the seam while the wood cards scroll under it */}
            <div className="hidden pt-1.5 pb-3 lg:sticky lg:top-[4.5rem] lg:z-20 lg:block">
              <div className="-mx-3 rounded-full border border-border/70 bg-background/95 px-3 py-1.5 shadow-[0_20px_36px_-30px_rgb(56_36_16/0.55)] backdrop-blur-md">
                <TabList
                  tabs={tabs}
                  tab={tab}
                  onSelect={openTab}
                  idPrefix="desk"
                  panelId="picker"
                />
              </div>
            </div>
            <div
              ref={pickerRef}
              id="picker"
              role="tabpanel"
              aria-labelledby={panelLabelId}
              className="scroll-mt-[12rem] lg:scroll-mt-[8.5rem]"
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
                  grain={grain}
                  selected={hardware}
                  onSelect={setHardware}
                />
              )}
            </div>
          </section>
        </div>
      </div>

      {/* Within reach of the thumb on phones */}
      <div className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-4 border-t border-border/70 bg-card/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-16px_34px_-26px_rgb(56_36_16/0.55)] backdrop-blur-xl lg:hidden">
        <Price material={material} hardware={hardware} total={price} />
        <Button variant="cedar" size="lg" onClick={addToCart} className="shrink-0">
          {t("addToCart")}
        </Button>
      </div>

      <ExpandImage
        isOpen={isPhotoOpen}
        onOpenChange={setIsPhotoOpen}
        src={hardware.image}
        alt={`${catalogName(hardware.name, locale)} ${catalogName(hardware.color, locale)}`}
      />
    </>
  );
}

function TabList(props: {
  tabs: { id: Tab; label: string; value: string }[];
  tab: Tab;
  onSelect: (tab: Tab) => void;
  idPrefix: string;
  panelId: string;
}) {
  const { tabs, tab, onSelect, idPrefix, panelId } = props;
  const t = useTranslations("customOrder");
  return (
    <div
      role="tablist"
      aria-label={t("title")}
      className="grid grid-cols-2 gap-1.5 rounded-full border border-border/70 bg-card/85 p-1.5 shadow-[0_18px_36px_-30px_rgb(56_36_16/0.55)]"
    >
      {tabs.map(({ id, label, value }) => {
        const active = tab === id;
        const Icon = id === "wood" ? LuTreeDeciduous : LuPenTool;
        return (
          <button
            key={id}
            type="button"
            role="tab"
            id={`${idPrefix}-tab-${id}`}
            aria-selected={active}
            aria-controls={panelId}
            onClick={() => onSelect(id)}
            className={cn(
              "flex min-w-0 items-center gap-2.5 rounded-full px-3 py-1.5 text-left transition-[background-color,color,box-shadow] duration-300 sm:px-4 sm:py-2",
              active
                ? "bg-ring text-white shadow-[0_14px_26px_-16px_rgb(168_69_10/0.95)]"
                : "text-muted-foreground hover:bg-secondary/70 hover:text-foreground",
            )}
          >
            <span
              aria-hidden
              className={cn(
                "flex size-7 shrink-0 items-center justify-center rounded-full transition-colors duration-300 sm:size-8",
                active
                  ? "bg-white/20 text-white"
                  : "bg-secondary text-foreground/70",
              )}
            >
              <Icon className="size-4" />
            </span>
            <span className="min-w-0 flex-1">
              <span
                className={cn(
                  "block text-[10px] leading-tight font-semibold tracking-[0.12em] uppercase",
                  active ? "text-white/80" : "text-muted-foreground",
                )}
              >
                {label}
              </span>
              <span className="block truncate text-sm leading-snug font-semibold">
                {value}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

function Price(props: { material: Material; hardware: Hardware; total: string }) {
  const { material, hardware, total } = props;
  const t = useTranslations("customOrder");
  const { format } = useLocalPrice();
  return (
    <p className="min-w-0 text-left leading-tight">
      <span className="block text-xl font-semibold tabular-nums">{total}</span>
      <span className="hidden truncate text-xs text-muted-foreground tabular-nums xs:block">
        {t("woodPlusHardware", {
          wood: format(material.price),
          hardware: format(hardware.price),
        })}
      </span>
    </p>
  );
}
