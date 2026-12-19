"use client";

import type { Product } from "@prisma/client";
import { useTranslations } from "next-intl";
import { useState } from "react";
import ExpandImage from "@/components/ExpandImage";
import ImageWithLoading from "@/components/ImageWithLoading";
import { useLocalPrice } from "@/components/LocalPrice";
import { Button } from "@/components/ui/button";
import { ToastAction } from "@/components/ui/toast";
import { useToast } from "@/components/ui/use-toast";
import { Link, useRouter } from "@/i18n/navigation";
import { useCartStore } from "../cart/store";

export default function ProductCard(props: { product: Product }) {
  const { product } = props;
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
    <li className="flex flex-col">
      <button
        type="button"
        className="cursor-zoom-in rounded-sm"
        aria-label={t("enlarge", { name: product.name })}
        onClick={() => setIsOpen(true)}
      >
        <ImageWithLoading
          width={500}
          height={500}
          sizes="(min-width: 1024px) 33vw, 50vw"
          src={product.image}
          alt=""
          className="aspect-square rounded-sm"
          quality={80}
        />
      </button>
      <div className="mt-4 flex flex-auto flex-col gap-x-4 gap-y-3 xl:flex-row xl:justify-between">
        <div>
          <h2 className="font-semibold leading-snug lg:text-lg">{product.name}</h2>
          <p className="mt-0.5 tabular-nums text-muted-foreground">
            {format(product.price)}
          </p>
          {product.description && (
            <p className="mt-2 text-sm">{product.description}</p>
          )}
        </div>
        {isInCart ? (
          <Button variant="outline" className="mt-auto shrink-0 xl:mt-0" asChild>
            <Link href="/cart">{t("inCart")}</Link>
          </Button>
        ) : (
          <Button className="mt-auto shrink-0 xl:mt-0" onClick={addToCart}>
            {t("addToCart")}
          </Button>
        )}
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
