"use client";

import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

// Shared chrome for the "add" dialogs: cream rounded card, serif title,
// description, fields and a right-aligned footer.
export default function CreateDialog(props: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  trigger: ReactNode;
  title: string;
  description: string;
  onSubmit: React.FormEventHandler<HTMLFormElement>;
  loading: boolean;
  canSubmit: boolean;
  children: ReactNode;
}) {
  const {
    open,
    onOpenChange,
    trigger,
    title,
    description,
    onSubmit,
    loading,
    canSubmit,
    children,
  } = props;
  const t = useTranslations("admin");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="w-[calc(100%-2rem)] gap-0 rounded-3xl border-border/70 bg-card p-0 shadow-[0_30px_70px_-30px_rgb(34_26_20/0.5)] sm:max-w-2xl sm:rounded-3xl">
        <DialogHeader className="gap-2 border-b border-border/70 px-6 pt-6 pb-5 pr-14 text-left sm:px-8 sm:pt-8">
          <span className="kicker text-[0.6875rem]">{t("catalog")}</span>
          <DialogTitle className="font-display text-2xl leading-tight font-medium tracking-[-0.02em] lg:text-[1.75rem]">
            {title}
          </DialogTitle>
          <DialogDescription className="text-sm leading-relaxed text-muted-foreground">
            {description}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} noValidate>
          <div className="grid gap-6 px-6 py-6 sm:grid-cols-[13rem_minmax(0,1fr)] sm:px-8">
            {children}
          </div>
          <DialogFooter className="gap-2 border-t border-border/70 bg-secondary/35 px-6 py-4 sm:gap-2 sm:px-8">
            <DialogClose asChild>
              <Button type="button" variant="ghost" className="h-11 px-5">
                {t("cancel")}
              </Button>
            </DialogClose>
            <Button
              type="submit"
              variant="cedar"
              className="h-11 px-6"
              isLoading={loading}
              disabled={!canSubmit || loading}
            >
              {t("add")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// Small labelled field wrapper used inside the dialogs
export function DialogField(props: {
  label: string;
  htmlFor: string;
  children: ReactNode;
}) {
  const { label, htmlFor, children } = props;
  return (
    <div className="flex flex-col gap-1.5">
      <label
        htmlFor={htmlFor}
        className="text-[0.6875rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase"
      >
        {label}
      </label>
      {children}
    </div>
  );
}
