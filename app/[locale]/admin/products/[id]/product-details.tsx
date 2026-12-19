"use client";

import type { Product } from "@prisma/client";
import { useTranslations } from "next-intl";
import { useCallback, useEffect } from "react";
import EditableField from "@/components/EditableField";
import Field from "@/components/Field";
import ImageInput from "@/components/ImageInput";
import { useToast } from "@/components/ui/use-toast";
import { cad } from "@/lib/currencyFormatter";
import { cn } from "@/lib/utils";
import { uploadImage } from "../../actions";
import useAdminStore from "../../store";
import { getProducts } from "../actions";

export default function ProductDetails(props: { productId: string }) {
  const { productId } = props;
  const { products, setProducts, updateProduct } = useAdminStore();
  const product = products[productId] ?? null;
  const t = useTranslations("admin");

  const { toast } = useToast();

  const errorToast = useCallback(
    () =>
      toast({
        title: t("errorGeneric"),
        variant: "destructive",
      }),
    [toast, t],
  );

  const successToast = useCallback(
    () =>
      toast({
        title: t("productUpdated"),
        variant: "success",
      }),
    [toast, t],
  );

  const handleUpdate = useCallback(
    async <P extends keyof Product>(
      property: P,
      value: Product[P],
    ): Promise<void> => {
      if (!product) {
        errorToast();
        return;
      }
      const success = await updateProduct(product.id, property, value);
      if (!success) {
        errorToast();
      }
    },
    [product, errorToast, updateProduct],
  );

  const handleUpdateImage = useCallback(
    async (image: string) => {
      if (!product) {
        errorToast();
        return;
      }
      // upload image
      const url = await uploadImage(image, 1024);
      if (!url) {
        errorToast();
        return;
      }
      const success = await updateProduct(product.id, "image", url);
      if (!success) {
        errorToast();
      }
      successToast();
    },
    [product, errorToast, updateProduct, successToast],
  );

  useEffect(() => {
    if (!product) getProducts().then((products) => setProducts(products));
  }, [product, setProducts]);

  if (!product) return null;

  return (
    <section className="grid gap-6 rounded-3xl border border-border/70 bg-card p-5 shadow-[0_24px_50px_-38px_rgb(56_36_16/0.45)] sm:grid-cols-[15rem_minmax(0,1fr)] sm:p-7 lg:gap-10">
      <div className="flex flex-col gap-2 sm:w-60">
        <ImageInput
          defaultImage={product.image}
          onChange={handleUpdateImage}
          className="w-full"
        />
        <p className="text-center text-xs text-muted-foreground">{t("imageHint")}</p>
      </div>

      <div className="flex min-w-0 flex-col divide-y divide-border/60">
        <Field label={t("name")}>
          <EditableField
            value={product.name}
            onChange={(value) => handleUpdate("name", value)}
          />
        </Field>
        <Field label={t("price")}>
          <EditableField
            placeholder={cad(product.price)}
            value={`${product.price}`}
            onChange={(value) => handleUpdate("price", Number(value))}
            type="number"
          />
        </Field>
        <Field label={t("quantity")}>
          <EditableField
            placeholder={`${product.quantity}`}
            value={`${product.quantity}`}
            onChange={(value) => handleUpdate("quantity", Number(value))}
            type="number"
            className={cn(
              "font-semibold tabular-nums",
              product.quantity > 0 ? "text-foreground" : "text-destructive",
            )}
          />
        </Field>
        <Field label={t("description")}>
          <EditableField
            value={product.description ?? ""}
            onChange={(value) => handleUpdate("description", value)}
            className="w-full"
            inputClassName="min-h-24 w-full"
            multiline
          />
        </Field>
      </div>
    </section>
  );
}
