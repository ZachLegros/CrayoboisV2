"use client";

import type { Material } from "@prisma/client";
import { useTranslations } from "next-intl";
import { useCallback, useEffect } from "react";
import EditableField from "@/components/EditableField";
import Field from "@/components/Field";
import ImageInput from "@/components/ImageInput";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/components/ui/use-toast";
import { cad } from "@/lib/currencyFormatter";
import { cn } from "@/lib/utils";
import { uploadImage } from "../../actions";
import useAdminStore from "../../store";
import { getMaterials } from "../actions";

export default function MaterialDetails(props: { materialId: string }) {
  const { materialId } = props;
  const { materials, setMaterials, updateMaterial } = useAdminStore();
  const material = materials[materialId] ?? null;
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
        title: t("materialUpdated"),
        variant: "success",
      }),
    [toast, t],
  );

  const handleUpdate = useCallback(
    async <P extends keyof Material>(
      property: P,
      value: Material[P],
    ): Promise<void> => {
      if (!material) {
        errorToast();
        return;
      }
      const success = await updateMaterial(material.id, property, value);
      if (!success) {
        errorToast();
      }
    },
    [material, errorToast, updateMaterial],
  );

  const handleUpdateImage = useCallback(
    async (image: string) => {
      if (!material) {
        errorToast();
        return;
      }
      // upload image
      const url = await uploadImage(image, 1024);
      if (!url) {
        errorToast();
        return;
      }
      const success = await updateMaterial(material.id, "image", url);
      if (!success) {
        errorToast();
      }
      successToast();
    },
    [material, errorToast, updateMaterial, successToast],
  );

  useEffect(() => {
    if (!material) getMaterials().then((materials) => setMaterials(materials));
  }, [material, setMaterials]);

  if (!material) return null;

  return (
    <section className="grid gap-6 rounded-3xl border border-border/70 bg-card p-5 shadow-[0_24px_50px_-38px_rgb(56_36_16/0.45)] sm:grid-cols-[15rem_minmax(0,1fr)] sm:p-7 lg:gap-10">
      <div className="flex flex-col gap-2 sm:w-60">
        <ImageInput
          defaultImage={material.image}
          onChange={handleUpdateImage}
          className="w-full"
        />
        <p className="text-center text-xs text-muted-foreground">{t("imageHint")}</p>
      </div>

      <div className="flex min-w-0 flex-col divide-y divide-border/60">
        <Field label={t("name")}>
          <EditableField
            value={material.name}
            onChange={(value) => handleUpdate("name", value)}
          />
        </Field>
        <Field label={t("enabled")}>
          <Switch
            aria-label={t("enabled")}
            checked={material.enabled}
            onCheckedChange={(checked) => handleUpdate("enabled", checked)}
          />
        </Field>
        <Field label={t("price")}>
          <EditableField
            placeholder={cad(material.price)}
            value={`${material.price}`}
            onChange={(value) => handleUpdate("price", Number(value))}
            type="number"
          />
        </Field>
        <Field label={t("quantity")}>
          <EditableField
            placeholder={`${material.quantity}`}
            value={`${material.quantity}`}
            onChange={(value) => handleUpdate("quantity", Number(value))}
            type="number"
            className={cn(
              "font-semibold tabular-nums",
              material.quantity > 0 ? "text-foreground" : "text-destructive",
            )}
          />
        </Field>
        <Field label={t("type")}>
          <EditableField
            value={material.type}
            onChange={(value) => handleUpdate("type", value)}
          />
        </Field>
        <Field label={t("origin")}>
          <EditableField
            value={material.origin}
            onChange={(value) => handleUpdate("origin", value)}
          />
        </Field>
      </div>
    </section>
  );
}
