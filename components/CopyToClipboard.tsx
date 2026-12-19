"use client";

import { useCopyToClipboard } from "@uidotdev/usehooks";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { FaCheck, FaCopy } from "react-icons/fa";
import { Button } from "@/components/ui/button";

export default function CopyToClipboard(props: { text: string }) {
  const { text } = props;
  const t = useTranslations("contact");
  const [copied, setCopied] = useState(false);
  const [_, copy] = useCopyToClipboard();

  const handleCopy = () => {
    copy(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <Button
      variant="outline"
      size="icon"
      aria-label={copied ? t("copied") : t("copy")}
      onClick={handleCopy}
    >
      {copied ? <FaCheck /> : <FaCopy />}
    </Button>
  );
}
