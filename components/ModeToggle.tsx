"use client";

import { MoonIcon, SunIcon } from "@radix-ui/react-icons";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";
import { useMediaQuery } from "@/lib/hooks";
import { gtLg } from "@/lib/mediaQueries";
import { cn } from "@/lib/utils";

export function ModeToggle(props: { className?: string }) {
  const { className } = props;
  const { resolvedTheme, setTheme } = useTheme();
  const isLargerScreen = useMediaQuery(gtLg);

  const toggleTheme = () => {
    setTheme(resolvedTheme === "light" ? "dark" : "light");
  };

  return (
    <Button
      variant="outline"
      className={cn("p-2 bg-transparent", className)}
      onClick={toggleTheme}
    >
      {!isLargerScreen && (
        <span className="inline-flex mr-2 lg:hidden lg:mr-0">Thème</span>
      )}
      {/* The server does not know the theme, so CSS picks the icon */}
      <SunIcon className="h-[1.2rem] w-[1.2rem] dark:hidden" />
      <MoonIcon className="hidden h-[1.2rem] w-[1.2rem] dark:block" />
    </Button>
  );
}
