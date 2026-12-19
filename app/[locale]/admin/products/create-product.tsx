"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import ImageInput from "@/components/ImageInput";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/use-toast";
import CreateDialog, { DialogField } from "../create-dialog";
import useAdminStore from "../store";
import { addNewProduct, getProducts } from "./actions";

type FormValues = {
  name: string;
  description: string;
  price: number;
  image: string;
  quantity: number;
};

export default function CreateProduct(props: { children: React.ReactNode }) {
  const { children } = props;
  const { toast } = useToast();
  const { setProducts } = useAdminStore();
  const t = useTranslations("admin");
  const { reset, resetField, setValue, control, handleSubmit, formState } =
    useForm<FormValues>({
      defaultValues: {
        name: "",
        description: "",
        price: 0,
        image: "",
        quantity: 0,
      },
    });
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const onSubmit = handleSubmit(async (data) => {
    try {
      setLoading(true);
      const success = await addNewProduct({ ...data });
      if (success) {
        setOpen(false);
        reset();
        getProducts().then((products) => setProducts(products));
        toast({ title: t("productAdded"), variant: "success" });
      } else {
        throw new Error("Failed to add product");
      }
    } catch (error) {
      console.error(error);
      toast({
        title: t("productAddError"),
        variant: "destructive",
      });
    }
    setLoading(false);
  });

  return (
    <CreateDialog
      open={open}
      onOpenChange={setOpen}
      trigger={children}
      title={t("addProduct")}
      description={t("addProductDescription")}
      onSubmit={onSubmit}
      loading={loading}
      canSubmit={formState.isValid}
    >
      <Controller
        name="image"
        control={control}
        rules={{ required: true }}
        render={({ field }) => (
          <div className="mx-auto flex w-44 flex-col gap-2 sm:mx-0 sm:w-full">
            <ImageInput
              {...field}
              onClear={() => resetField("image")}
              onChange={(image) => {
                setValue("image", image, { shouldValidate: true });
              }}
            />
            <p className="text-center text-xs text-muted-foreground">
              {t("imageHint")}
            </p>
          </div>
        )}
      />
      <div className="flex min-w-0 flex-col gap-4">
        <Controller
          name="name"
          control={control}
          rules={{ required: true }}
          render={({ field }) => (
            <DialogField label={t("name")} htmlFor="product-name">
              <Input {...field} id="product-name" placeholder={t("name")} />
            </DialogField>
          )}
        />
        <Controller
          name="description"
          control={control}
          rules={{ required: true }}
          render={({ field }) => (
            <DialogField label={t("description")} htmlFor="product-description">
              <textarea
                {...field}
                id="product-description"
                placeholder="Ce stylo magnifique..."
                className="flex min-h-20 w-full rounded-xl border border-input bg-card/70 px-3.5 py-2.5 text-sm leading-relaxed text-foreground shadow-[inset_0_1px_2px_rgb(35_28_22/0.06)] transition-[border-color,box-shadow] placeholder:text-muted-foreground focus-visible:border-ring focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring/25 disabled:cursor-not-allowed disabled:opacity-50"
              />
            </DialogField>
          )}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Controller
            name="price"
            control={control}
            rules={{
              required: true,
              validate: (value) => value >= 0,
              onChange: (e) => {
                setValue("price", parseFloat(e.target.value));
              },
            }}
            render={({ field }) => (
              <DialogField label={t("price")} htmlFor="product-price">
                <Input
                  {...field}
                  id="product-price"
                  type="number"
                  placeholder={t("price")}
                  min={0}
                  step={0.01}
                  className="tabular-nums"
                />
              </DialogField>
            )}
          />
          <Controller
            name="quantity"
            control={control}
            rules={{
              required: true,
              validate: (value) => value >= 0,
              onChange: (e) => {
                setValue("quantity", parseInt(e.target.value, 10));
              },
            }}
            render={({ field }) => (
              <DialogField label={t("quantity")} htmlFor="product-quantity">
                <Input
                  {...field}
                  id="product-quantity"
                  type="number"
                  placeholder={t("quantity")}
                  min={0}
                  step={1}
                  className="tabular-nums"
                />
              </DialogField>
            )}
          />
        </div>
      </div>
    </CreateDialog>
  );
}
