"use client";

import { useTranslations } from "next-intl";
import { useCallback, useId, useState } from "react";
import { LuImagePlus, LuX } from "react-icons/lu";
import { Input, type InputProps } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import ImageWithLoading from "./ImageWithLoading";
import { AspectRatio } from "./ui/aspect-ratio";
import { Button } from "./ui/button";

export default function ImageInput(
  props: Omit<InputProps, "onChange"> & {
    defaultImage?: string;
    onChange?: (b64Image: string) => void;
    onClear?: () => void;
    aspectRatio?: number;
    className?: string;
  },
) {
  const {
    onClear,
    aspectRatio = 1,
    defaultImage = null,
    className,
    value: _value,
    onChange: _onChange,
    ...otherProps
  } = props;
  const t = useTranslations("admin");
  const inputId = useId();
  const [image, setImage] = useState<string | null>(defaultImage);

  const handleFileChange = useCallback(
    async (event: React.ChangeEvent<HTMLInputElement>) => {
      if (!event.target.files?.[0]) return;
      const reader = new FileReader();
      reader.onload = () => {
        const dataURI = reader.result;
        const img = new Image();
        img.onload = async () => {
          const resizedImageURI = resizeImage(img, 400);
          props.onChange?.(resizedImageURI);
          setImage(resizedImageURI);
        };
        img.src = dataURI as string;
      };
      reader.readAsDataURL(event.target.files[0]);
    },
    [],
  );

  return (
    <div className={cn("w-full", className)}>
      <AspectRatio
        ratio={aspectRatio}
        className={cn(
          "group relative overflow-hidden rounded-2xl border border-border/70 bg-secondary/40",
          !image && "bg-card/50",
        )}
      >
        {image ? (
          <>
            <ImageWithLoading
              src={image}
              width={400}
              height={400}
              alt={t("image")}
              className="h-full w-full rounded-2xl"
            />
            <Button
              type="button"
              size="icon"
              variant="secondary"
              aria-label={t("removeImage")}
              className="absolute top-2 right-2 z-10 size-9 rounded-full border border-border/70 bg-card/90 text-foreground shadow-sm hover:bg-card"
              onClick={() => {
                setImage(null);
                onClear?.();
              }}
            >
              <LuX className="size-4" />
            </Button>
          </>
        ) : (
          <>
            <Input
              type="file"
              id={inputId}
              accept="image/*"
              aria-label={t("selectImage")}
              className="absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0"
              {...otherProps}
              onChange={handleFileChange}
            />
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2.5 rounded-2xl border-2 border-dashed border-input/60 text-muted-foreground transition-colors group-hover:border-ring/60 group-hover:bg-card/70 group-hover:text-foreground">
              <span className="flex size-12 items-center justify-center rounded-full bg-amber/15 text-ring">
                <LuImagePlus className="size-5" />
              </span>
              <span className="px-3 text-center text-sm font-medium">
                {t("selectImage")}
              </span>
            </div>
          </>
        )}
      </AspectRatio>
    </div>
  );
}

function resizeImage(imgEl: HTMLImageElement, width: number) {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d") as CanvasRenderingContext2D;

  const aspect = imgEl.width / imgEl.height;

  canvas.width = width;
  canvas.height = width / aspect;

  ctx.drawImage(imgEl, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL();
}
