"use client";

import type { Hardware } from "@prisma/client";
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
import { getHardwares } from "../actions";

export default function HardwareDetails(props: { hardwareId: string }) {
  const { hardwareId } = props;
  const { hardwares, setHardwares, updateHardware } = useAdminStore();
  const hardware = hardwares[hardwareId] ?? null;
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
        title: t("hardwareUpdated"),
        variant: "success",
      }),
    [toast, t],
  );

  const handleUpdate = useCallback(
    async <P extends keyof Hardware>(
      property: P,
      value: Hardware[P],
    ): Promise<void> => {
      if (!hardware) {
        errorToast();
        return;
      }
      const success = await updateHardware(hardware.id, property, value);
      if (!success) {
        errorToast();
      }
    },
    [hardware, errorToast, updateHardware],
  );

  const handleUpdateImage = useCallback(
    async (image: string) => {
      if (!hardware) {
        errorToast();
        return;
      }
      // upload image
      const url = await uploadImage(image, 1024);
      if (!url) {
        errorToast();
        return;
      }
      const success = await updateHardware(hardware.id, "image", url);
      if (!success) {
        errorToast();
      }
      successToast();
    },
    [hardware, errorToast, updateHardware, successToast],
  );

  useEffect(() => {
    if (!hardware) getHardwares().then((hardwares) => setHardwares(hardwares));
  }, [hardware, setHardwares]);

  if (!hardware) return null;

  return (
    <section className="grid gap-6 rounded-3xl border border-border/70 bg-card p-5 shadow-[0_24px_50px_-38px_rgb(56_36_16/0.45)] sm:grid-cols-[15rem_minmax(0,1fr)] sm:p-7 lg:gap-10">
      <div className="flex flex-col gap-2 sm:w-60">
        <ImageInput
          defaultImage={hardware.image}
          onChange={handleUpdateImage}
          className="w-full"
        />
        <p className="text-center text-xs text-muted-foreground">{t("imageHint")}</p>
      </div>

      <div className="flex min-w-0 flex-col divide-y divide-border/60">
        <Field label={t("name")}>
          <EditableField
            value={hardware.name}
            onChange={(value) => handleUpdate("name", value)}
          />
        </Field>
        <Field label={t("enabled")}>
          <Switch
            aria-label={t("enabled")}
            checked={hardware.enabled}
            onCheckedChange={(checked) => handleUpdate("enabled", checked)}
          />
        </Field>
        <Field label={t("price")}>
          <EditableField
            placeholder={cad(hardware.price)}
            value={`${hardware.price}`}
            onChange={(value) => handleUpdate("price", Number(value))}
            type="number"
          />
        </Field>
        <Field label={t("quantity")}>
          <EditableField
            placeholder={`${hardware.quantity}`}
            value={`${hardware.quantity}`}
            onChange={(value) => handleUpdate("quantity", Number(value))}
            type="number"
            className={cn(
              "font-semibold tabular-nums",
              hardware.quantity > 0 ? "text-foreground" : "text-destructive",
            )}
          />
        </Field>
        <Field label={t("color")}>
          <EditableField
            placeholder={`${hardware.color}`}
            value={hardware.color}
            onChange={(value) => handleUpdate("color", value)}
          />
        </Field>
      </div>
    </section>
  );
}
