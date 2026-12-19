"use client";

import { useTranslations } from "next-intl";
import { type HTMLInputTypeAttribute, useEffect, useRef, useState } from "react";
import { LuCheck, LuPencil, LuX } from "react-icons/lu";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export default function EditableField(props: {
  value: string;
  onChange: (value: string) => void;
  type?: HTMLInputTypeAttribute;
  placeholder?: string;
  className?: string;
  inputClassName?: string;
  multiline?: boolean;
}) {
  const {
    type = "text",
    value,
    placeholder,
    onChange,
    multiline = false,
    className,
    inputClassName,
  } = props;
  const t = useTranslations("admin");
  const [isEditing, setIsEditing] = useState(false);
  const [inputValue, setInputValue] = useState(value);
  const inputRef = useRef<HTMLInputElement | HTMLTextAreaElement>(null);

  // The user opened the field: move keyboard focus into it once mounted
  useEffect(() => {
    if (!isEditing) return;
    const frame = requestAnimationFrame(() => {
      inputRef.current?.focus();
      const end = inputRef.current?.value.length ?? 0;
      inputRef.current?.setSelectionRange(end, end);
    });
    return () => cancelAnimationFrame(frame);
  }, [isEditing]);

  const handleEdit = () => {
    setInputValue(value);
    setIsEditing(true);
  };

  const handleSave = () => {
    setIsEditing(false);
    onChange(inputValue);
  };

  const handleCancel = () => {
    setIsEditing(false);
    setInputValue(value);
  };

  const display = placeholder ?? value;

  if (isEditing) {
    return (
      <div className={cn("flex w-full items-start gap-2", className)}>
        {multiline ? (
          <textarea
            ref={inputRef as React.RefObject<HTMLTextAreaElement>}
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") handleCancel();
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) handleSave();
            }}
            aria-label={t("edit")}
            className={cn(
              "min-h-24 w-full min-w-0 flex-1 rounded-xl border border-input bg-card/70 px-3.5 py-2.5 text-sm leading-relaxed text-foreground shadow-[inset_0_1px_2px_rgb(35_28_22/0.06)] transition-[border-color,box-shadow] placeholder:text-muted-foreground focus-visible:border-ring focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring/25",
              inputClassName,
            )}
          />
        ) : (
          <Input
            ref={inputRef as React.RefObject<HTMLInputElement>}
            type={type}
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleSave();
              if (e.key === "Escape") handleCancel();
            }}
            aria-label={t("edit")}
            className={cn("min-w-0 flex-1", inputClassName)}
          />
        )}
        <Button
          type="button"
          size="icon"
          aria-label={t("save")}
          className="size-11 shrink-0 rounded-full bg-success text-white hover:bg-success/90"
          onClick={handleSave}
        >
          <LuCheck className="size-[18px]" />
        </Button>
        <Button
          type="button"
          size="icon"
          variant="ghost"
          aria-label={t("cancel")}
          className="size-11 shrink-0 rounded-full bg-destructive/10 text-destructive hover:bg-destructive/15 hover:text-destructive"
          onClick={handleCancel}
        >
          <LuX className="size-[18px]" />
        </Button>
      </div>
    );
  }

  return (
    <div className={cn("group flex min-h-11 items-center gap-2", className)}>
      <span
        className={cn(
          "min-w-0 flex-1 text-base leading-relaxed font-medium text-foreground",
          multiline && "whitespace-pre-wrap break-words",
          display === "" && "text-muted-foreground",
        )}
      >
        {display === "" ? "—" : display}
      </span>
      <Button
        type="button"
        size="icon"
        variant="ghost"
        aria-label={t("edit")}
        className="size-11 shrink-0 rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
        onClick={handleEdit}
      >
        <LuPencil className="size-4" />
      </Button>
    </div>
  );
}
