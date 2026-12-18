"use client";

import { CheckIcon } from "@radix-ui/react-icons";
import { cn } from "@/lib/utils";
import { Button } from "./ui/button";

export default function CheckButton(props: {
  isChecked: boolean;
  onClick: () => void;
  children: React.ReactNode;
  isDisabled?: boolean;
  className?: string;
}) {
  const { isChecked, onClick, children, className, isDisabled } = props;

  return (
    <Button
      className={cn("flex justify-between p-3 text-lg font-semibold", className)}
      variant="ghost"
      role="checkbox"
      aria-checked={isChecked}
      onClick={onClick}
      disabled={isDisabled}
    >
      {children}
      <span
        className={cn(
          "h-4 w-4 shrink-0 rounded-sm border border-primary shadow-sm",
          isChecked
            ? "bg-primary text-primary-foreground"
            : "bg-primary/25 text-foreground",
        )}
      >
        {isChecked && <CheckIcon className="h-4 w-4" />}
      </span>
    </Button>
  );
}
