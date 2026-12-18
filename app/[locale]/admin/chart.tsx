"use client";

import dynamic from "next/dynamic";
import { useMemo } from "react";
import type { Props as ApexChartProps } from "react-apexcharts";
import { Spinner } from "@/components/ui/spinner";

export default function Chart(props: ApexChartProps) {
  const { ...chartProps } = props;

  const ApexChart = useMemo(
    () =>
      dynamic(() => import("react-apexcharts"), {
        ssr: false,
        loading: () => (
          <div className="flex justify-center items-center w-full h-full rounded-none">
            <Spinner />
          </div>
        ),
      }),
    [],
  );

  return <ApexChart {...chartProps} />;
}
