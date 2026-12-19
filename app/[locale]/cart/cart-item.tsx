import { useLocale, useTranslations } from "next-intl";
import { LuMinus, LuPlus, LuTrash2 } from "react-icons/lu";
import { useLocalPrice } from "@/components/LocalPrice";
import ProductThumb from "@/components/ProductThumb";
import { Button } from "@/components/ui/button";
import { productName } from "@/lib/catalog-names";
import { type DbProduct, getProductMaxQuantity } from "@/lib/productUtils";
import { useCartStore } from "./store";

export default function CartItem(props: {
  product: DbProduct;
  quantity: number;
  index?: number;
}) {
  const { product, quantity, index = 0 } = props;
  const { cart } = useCartStore();
  const t = useTranslations("cart");
  const locale = useLocale();
  const name = productName(product, locale);
  const { format } = useLocalPrice();
  const max = getProductMaxQuantity(product);

  const setQuantity = (value: number) =>
    cart.updateItem(product.id, "quantity", value);

  return (
    <li
      className="panel relative flex animate-fade-up flex-col gap-4 rounded-3xl p-4 transition-[border-color,box-shadow] duration-300 hover:border-ring/40 sm:flex-row sm:gap-5 sm:p-5"
      style={{ animationDelay: `${Math.min(index, 6) * 70}ms` }}
    >
      <ProductThumb product={product} className="w-36 self-start xs:w-44 sm:w-44" />
      <div className="flex min-w-0 flex-auto flex-col justify-between gap-4 py-0.5 sm:py-1">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h2 className="font-display text-xl leading-snug tracking-[-0.01em] lg:text-[1.375rem]">
              {name}
            </h2>
            <p className="mt-1 text-sm tabular-nums text-muted-foreground">
              {quantity > 1
                ? t("each", { price: format(product.price) })
                : format(product.price)}
            </p>
          </div>
          <p className="shrink-0 font-display text-xl font-semibold tabular-nums sm:text-2xl">
            {format(product.price * quantity)}
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
          {max > 1 ? (
            <fieldset className="flex items-center rounded-full border border-border bg-card/80 p-1 shadow-[0_6px_16px_-14px_rgb(56_36_16/0.5)]">
              <legend className="sr-only">{t("quantity")}</legend>
              <Button
                size="icon"
                variant="ghost"
                className="size-11 rounded-full text-foreground hover:bg-secondary"
                aria-label={t("decrease")}
                disabled={quantity <= 1}
                onClick={() => setQuantity(quantity - 1)}
              >
                <LuMinus className="size-4" />
              </Button>
              <output
                className="w-8 text-center text-base font-semibold tabular-nums"
                aria-live="polite"
              >
                {quantity}
              </output>
              <Button
                size="icon"
                variant="ghost"
                className="size-11 rounded-full text-foreground hover:bg-secondary"
                aria-label={t("increase")}
                disabled={quantity >= max}
                onClick={() => setQuantity(quantity + 1)}
              >
                <LuPlus className="size-4" />
              </Button>
            </fieldset>
          ) : (
            <p className="inline-flex items-center gap-2 rounded-full bg-secondary/70 px-3.5 py-2.5 text-sm font-medium text-muted-foreground">
              <span className="size-1.5 rounded-full bg-ring" aria-hidden="true" />
              {t("inStock")}
            </p>
          )}
          <Button
            variant="ghost"
            size="sm"
            className="h-11 gap-2 rounded-full px-4 text-sm font-medium text-muted-foreground transition-colors hover:bg-destructive-faded hover:text-destructive-faded-foreground"
            aria-label={t("removeItem", { name })}
            onClick={() => cart.removeItem(product.id)}
          >
            <LuTrash2 className="size-4" />
            {t("remove")}
          </Button>
        </div>
      </div>
    </li>
  );
}
