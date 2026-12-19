"use client";

import { useMediaQuery } from "@uidotdev/usehooks";
import { useMemo, useState } from "react";
import { LuCheck, LuChevronsUpDown } from "react-icons/lu";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandGroup,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Drawer, DrawerContent, DrawerTrigger } from "@/components/ui/drawer";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { gtSm } from "@/lib/mediaQueries";
import { cn } from "@/lib/utils";

export function ComboBoxResponsive(props: {
  items: { [key: string]: string };
  defaultKey?: string;
  onValueChange?: (value: string) => void;
}) {
  const { items, defaultKey, onValueChange } = props;
  const [open, setOpen] = useState(false);
  const isDesktop = useMediaQuery(gtSm);
  const [selectedKey, setSelectedKey] = useState(
    defaultKey ?? Object.keys(items)[0],
  );

  const itemsList = useMemo(() => {
    const handleValueChange = (value: string) => {
      setSelectedKey(value);
      onValueChange?.(value);
    };
    return Object.keys(items).map((key) => {
      const isSelected = key === selectedKey;
      return (
        <CommandItem
          key={key}
          value={key}
          onSelect={(value) => {
            handleValueChange(value);
            setOpen(false);
          }}
          className={cn(
            "cursor-pointer rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
            isSelected && "text-foreground",
          )}
        >
          {items[key]}
          <LuCheck
            aria-hidden="true"
            className={cn(
              "ml-auto size-4 text-ring transition-opacity",
              isSelected ? "opacity-100" : "opacity-0",
            )}
          />
        </CommandItem>
      );
    });
  }, [items, onValueChange, selectedKey]);

  const trigger = (
    <Button
      variant="outline"
      role="combobox"
      aria-expanded={open}
      className={cn(
        "h-11 min-w-[8.5rem] justify-between gap-2 rounded-full px-4",
        isDesktop && "w-[10rem]",
      )}
    >
      {items[selectedKey]}
      <LuChevronsUpDown className="size-4 shrink-0 opacity-55" aria-hidden="true" />
    </Button>
  );

  if (isDesktop) {
    return (
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>{trigger}</PopoverTrigger>
        <PopoverContent
          className="w-[12rem] rounded-2xl border-border/70 bg-card p-1.5 shadow-xl"
          align="end"
        >
          <Command className="bg-transparent" defaultValue={selectedKey}>
            <CommandList>
              <CommandGroup className="p-0">{itemsList}</CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    );
  }

  return (
    <Drawer open={open} onOpenChange={setOpen}>
      <DrawerTrigger asChild>{trigger}</DrawerTrigger>
      <DrawerContent className="rounded-t-3xl border-border/70 bg-card">
        <div className="border-t border-border/70 p-2">
          <Command className="bg-transparent" defaultValue={selectedKey}>
            <CommandList>
              <CommandGroup className="p-0">{itemsList}</CommandGroup>
            </CommandList>
          </Command>
        </div>
      </DrawerContent>
    </Drawer>
  );
}
