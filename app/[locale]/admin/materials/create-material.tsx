"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import ImageInput from "@/components/ImageInput";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/use-toast";
import CreateDialog, { DialogField } from "../create-dialog";
import useAdminStore from "../store";
import { addNewMaterial, getMaterials } from "./actions";

type FormValues = {
  name: string;
  type: string;
  origin: string;
  price: number;
  image: string;
  quantity: number;
};

export default function CreateMaterial(props: { children: React.ReactNode }) {
  const { children } = props;
  const { toast } = useToast();
  const { setMaterials } = useAdminStore();
  const t = useTranslations("admin");
  const { reset, resetField, setValue, control, handleSubmit, formState } =
    useForm<FormValues>({
      defaultValues: {
        name: "",
        type: "",
        origin: "",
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
      const success = await addNewMaterial({ ...data });
      if (success) {
        setOpen(false);
        reset();
        getMaterials().then((materials) => setMaterials(materials));
        toast({ title: t("materialAdded"), variant: "success" });
      } else {
        throw new Error("Failed to add material");
      }
    } catch (error) {
      console.error(error);
      toast({
        title: t("materialAddError"),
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
      title={t("addMaterial")}
      description={t("addMaterialDescription")}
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
            <DialogField label={t("name")} htmlFor="material-name">
              <Input {...field} id="material-name" placeholder={t("name")} />
            </DialogField>
          )}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Controller
            name="type"
            control={control}
            rules={{ required: true }}
            render={({ field }) => (
              <DialogField label={t("type")} htmlFor="material-type">
                <Input {...field} id="material-type" placeholder={t("type")} />
              </DialogField>
            )}
          />
          <Controller
            name="origin"
            control={control}
            rules={{ required: true }}
            render={({ field }) => (
              <DialogField label={t("origin")} htmlFor="material-origin">
                <Input {...field} id="material-origin" placeholder={t("origin")} />
              </DialogField>
            )}
          />
        </div>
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
              <DialogField label={t("price")} htmlFor="material-price">
                <Input
                  {...field}
                  id="material-price"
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
              <DialogField label={t("quantity")} htmlFor="material-quantity">
                <Input
                  {...field}
                  id="material-quantity"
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
