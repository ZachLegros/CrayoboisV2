"use client";

import type { Product } from "@prisma/client";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { LuCheck, LuShoppingBag, LuZoomIn } from "react-icons/lu";
import ExpandImage from "@/components/ExpandImage";
import ImageWithLoading from "@/components/ImageWithLoading";
import { useLocalPrice } from "@/components/LocalPrice";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ToastAction } from "@/components/ui/toast";
import { useToast } from "@/components/ui/use-toast";
import { Link, useRouter } from "@/i18n/navigation";
import { useCartStore } from "../cart/store";

export default function ProductCard(props: { product: Product; index?: number }) {
  const { product, index = 0 } = props;
  const t = useTranslations("products");
  const { format } = useLocalPrice();
  const router = useRouter();
  const { toast } = useToast();
  const { cart, cartState } = useCartStore();
  const [isOpen, setIsOpen] = useState(false);
  const isInCart = cartState.items.some((item) => item.product.id === product.id);

  const addToCart = () => {
    cart.addItem(product);
    toast({
      title: t("addedToCart", { name: product.name }),
      action: (
        <ToastAction altText={t("goToCart")} onClick={() => router.push("/cart")}>
          {t("goToCart")}
        </ToastAction>
      ),
    });
  };

  return (
    <li
      className="flex animate-fade-up flex-col"
      style={{ animationDelay: `${Math.min(index, 7) * 70}ms` }}
    >
      <div className="group relative rounded-[1.75rem]">
        <button
          type="button"
          className="block w-full cursor-zoom-in overflow-hidden rounded-[1.75rem] border border-border/60 bg-card text-left shadow-[0_26px_48px_-36px_rgb(56_36_16/0.5)] transition-shadow duration-500 hover:shadow-[0_36px_60px_-38px_rgb(56_36_16/0.55)]"
          aria-label={t("enlarge", { name: product.name })}
          onClick={() => setIsOpen(true)}
        >
          <ImageWithLoading
            width={500}
            height={500}
            src={product.image}
            alt=""
            className="aspect-[5/4] w-full [&>img]:transition-transform [&>img]:duration-700 [&>img]:ease-out [&>img]:group-hover:scale-[1.04]"
          />
        </button>
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 rounded-[1.75rem] ring-1 ring-black/5 ring-inset"
        />
        <span
          aria-hidden
          className="pointer-events-none absolute top-3 right-3 hidden size-10 scale-90 items-center justify-center rounded-full bg-cream/90 text-foreground shadow-[0_12px_24px_-14px_rgb(56_36_16/0.6)] ring-1 ring-border/60 backdrop-blur-sm transition-transform duration-300 group-hover:scale-100 group-focus-within:scale-100 lg:opacity-0 lg:group-hover:opacity-100 lg:group-focus-within:opacity-100 lg:pointer-fine:flex"
        >
          <LuZoomIn className="size-[18px]" />
        </span>
        <Badge
          variant="outline"
          className="absolute bottom-3 left-3 border-border/70 bg-cream/90 font-semibold text-foreground backdrop-blur-sm"
        >
          {t("handmadeBadge")}
        </Badge>
      </div>

      <div className="mt-4 flex flex-1 flex-col px-0.5 sm:px-1">
        <h2 className="font-display text-lg leading-tight font-medium tracking-[-0.015em] lg:text-[1.4rem]">
          {product.name}
        </h2>
        {product.description && (
          <p className="mt-1.5 line-clamp-3 text-sm leading-relaxed text-muted-foreground">
            {product.description}
          </p>
        )}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-x-3 gap-y-2.5">
          <p className="font-display text-xl font-medium tracking-[-0.01em] tabular-nums lg:text-2xl">
            {format(product.price)}
          </p>
          {isInCart ? (
            <Button
              variant="outline"
              className="shrink-0 gap-1.5 px-3 text-[0.8125rem] sm:px-5 sm:text-sm"
              asChild
            >
              <Link href="/cart">
                <LuCheck
                  aria-hidden
                  className="size-4 text-ring"
                  strokeWidth={2.5}
                />
                {t("inCart")}
              </Link>
            </Button>
          ) : (
            <Button
              className="shrink-0 gap-1.5 px-3 text-[0.8125rem] sm:px-5 sm:text-sm"
              onClick={addToCart}
            >
              <LuShoppingBag aria-hidden className="size-4" />
              {t("addToCart")}
            </Button>
          )}
        </div>
      </div>

      <ExpandImage
        isOpen={isOpen}
        onOpenChange={setIsOpen}
        src={product.image}
        alt={product.name}
      />
    </li>
  );
}
