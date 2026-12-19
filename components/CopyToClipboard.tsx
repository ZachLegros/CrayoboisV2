"use client";

import { useCopyToClipboard } from "@uidotdev/usehooks";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { LuCheck, LuCopy } from "react-icons/lu";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function CopyToClipboard(props: { text: string }) {
  const { text } = props;
  const t = useTranslations("contact");
  const [copied, setCopied] = useState(false);
  const [, copy] = useCopyToClipboard();

  const handleCopy = () => {
    copy(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <Button
      variant="outline"
      size="icon"
      aria-label={copied ? t("copied") : t("copy")}
      title={copied ? t("copied") : t("copy")}
      onClick={handleCopy}
      className={cn(
        "transition-[background-color,color,border-color,transform] duration-300",
        copied && "border-success/40 bg-success/10 text-success",
      )}
    >
      {copied ? (
        <LuCheck className="size-[18px]" />
      ) : (
        <LuCopy className="size-[17px]" />
      )}
    </Button>
  );
}
