"use client";

import { Cross2Icon } from "@radix-ui/react-icons";
import ImageWithLoading from "./ImageWithLoading";
import { Dialog, DialogContent, DialogTitle } from "./ui/dialog";

export default function ExpandImage(props: {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  src: string;
  alt: string;
}) {
  const { isOpen, onOpenChange, src, alt } = props;
  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent
        className="w-[min(92vw,82vh,40rem)] gap-0 overflow-hidden rounded-3xl border-0 bg-card p-0"
        aria-describedby={undefined}
      >
        <div className="relative overflow-hidden">
          <ImageWithLoading
            src={src}
            alt={alt}
            width={500}
            height={500}
            className="aspect-square w-full"
          />
          <span className="pointer-events-none absolute inset-0 rounded-t-3xl ring-1 ring-black/5 ring-inset" />
        </div>
        <DialogTitle className="flex items-center justify-between gap-4 px-6 py-5 font-display text-xl font-medium">
          {alt}
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-secondary text-foreground/70">
            <Cross2Icon className="size-4" />
          </span>
        </DialogTitle>
      </DialogContent>
    </Dialog>
  );
}
