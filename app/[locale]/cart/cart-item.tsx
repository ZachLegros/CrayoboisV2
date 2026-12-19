import { MinusIcon, PlusIcon } from "@radix-ui/react-icons";
import { useTranslations } from "next-intl";
import { useLocalPrice } from "@/components/LocalPrice";
import ProductThumb from "@/components/ProductThumb";
import { Button } from "@/components/ui/button";
import { type DbProduct, getProductMaxQuantity } from "@/lib/productUtils";
import { useCartStore } from "./store";

export default function CartItem(props: { product: DbProduct; quantity: number }) {
  const { product, quantity } = props;
  const { cart } = useCartStore();
  const t = useTranslations("cart");
  const { format } = useLocalPrice();
  const max = getProductMaxQuantity(product);

  const setQuantity = (value: number) =>
    cart.updateItem(product.id, "quantity", value);

  return (
    <li className="flex gap-4 py-5 first:pt-0 sm:gap-6">
      <ProductThumb product={product} className="w-28 self-start sm:w-48" />
      <div className="flex min-w-0 flex-auto flex-col justify-between gap-4">
        <div className="flex flex-col justify-between gap-x-6 gap-y-1 sm:flex-row">
          <h2 className="font-semibold leading-snug lg:text-lg">{product.name}</h2>
          <p className="shrink-0 tabular-nums sm:text-right">
            <span className="font-semibold lg:text-lg">
              {format(product.price * quantity)}
            </span>
            {quantity > 1 && (
              <span className="ml-2 text-sm text-muted-foreground sm:ml-0 sm:block">
                {t("each", { price: format(product.price) })}
              </span>
            )}
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          {max > 1 ? (
            <fieldset className="flex items-center rounded-full border border-input">
              <legend className="sr-only">{t("quantity")}</legend>
              <Button
                size="icon"
                variant="ghost"
                aria-label={t("decrease")}
                disabled={quantity <= 1}
                onClick={() => setQuantity(quantity - 1)}
              >
                <MinusIcon />
              </Button>
              <output className="w-7 text-center font-semibold tabular-nums">
                {quantity}
              </output>
              <Button
                size="icon"
                variant="ghost"
                aria-label={t("increase")}
                disabled={quantity >= max}
                onClick={() => setQuantity(quantity + 1)}
              >
                <PlusIcon />
              </Button>
            </fieldset>
          ) : (
            <p className="text-sm text-muted-foreground">{t("inStock")}</p>
          )}
          <Button
            variant="link"
            className="px-0"
            aria-label={t("removeItem", { name: product.name })}
            onClick={() => cart.removeItem(product.id)}
          >
            {t("remove")}
          </Button>
        </div>
      </div>
    </li>
  );
}
