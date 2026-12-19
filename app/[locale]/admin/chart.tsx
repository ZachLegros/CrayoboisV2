"use client";

import dynamic from "next/dynamic";
import { useMemo } from "react";
import type { Props as ApexChartProps } from "react-apexcharts";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";

export default function Chart(props: ApexChartProps) {
  const { className, ...chartProps } = props;

  const ApexChart = useMemo(
    () =>
      dynamic(() => import("react-apexcharts"), {
        ssr: false,
        loading: () => (
          <div className="flex h-full w-full items-center justify-center">
            <Spinner className="size-6 text-ring" />
          </div>
        ),
      }),
    [],
  );

  return (
    <div className={cn("h-full w-full [&_.apexcharts-canvas]:!mx-auto", className)}>
      <ApexChart {...chartProps} />
    </div>
  );
}
