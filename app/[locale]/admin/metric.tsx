"use client";

import type { ApexOptions } from "apexcharts";
import { useTranslations } from "next-intl";
import { LuCoins, LuReceipt, LuUsers } from "react-icons/lu";
import Stat from "@/components/Stat";
import Chart from "./chart";
import { chartPrimary } from "./common";

const metricIcons = {
  grossRevenue: LuCoins,
  orders: LuReceipt,
  clients: LuUsers,
} as const;

export type MetricKey = keyof typeof metricIcons;

export default function Metric(props: {
  metricKey: MetricKey;
  name: string;
  data: { x: number; y: number }[];
  currentValue: string;
}) {
  const { metricKey, name, data, currentValue } = props;
  const t = useTranslations("admin");
  const Icon = metricIcons[metricKey];

  const options: ApexOptions = {
    chart: {
      sparkline: {
        enabled: true,
      },
      animations: {
        enabled: false,
      },
      fontFamily: "inherit",
    },
    colors: [chartPrimary],
    stroke: {
      curve: "smooth",
      colors: [chartPrimary],
      width: 1.6,
    },
    fill: {
      type: "gradient",
      gradient: {
        shadeIntensity: 0,
        opacityFrom: 0.22,
        opacityTo: 0,
        stops: [0, 100],
        colorStops: [
          [
            { offset: 0, color: chartPrimary, opacity: 0.24 },
            { offset: 100, color: chartPrimary, opacity: 0 },
          ],
        ],
      },
    },
    grid: {
      show: false,
    },
    markers: {
      size: 0,
      hover: {
        size: 3,
      },
    },
    yaxis: {
      min: 0,
      show: false,
    },
    xaxis: {
      crosshairs: {
        show: false,
      },
    },
    tooltip: {
      enabled: false,
    },
  };

  const series: ApexOptions["series"] = [
    {
      name,
      data,
      color: chartPrimary,
    },
  ];

  return (
    <div className="relative flex min-w-0 flex-col overflow-hidden rounded-3xl border border-border/70 bg-card/85 shadow-[0_18px_40px_-32px_rgb(56_36_16/0.4)]">
      <div className="flex items-start justify-between gap-3 px-5 pt-5 lg:px-6 lg:pt-6">
        <Stat name={name} value={currentValue} />
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-amber/15 text-ring">
          <Icon className="size-[18px]" aria-hidden="true" />
        </span>
      </div>

      {data.length > 0 ? (
        <div className="mt-4 h-20 w-full px-1">
          <Chart
            options={options}
            series={series}
            type="area"
            height="100%"
            width="100%"
          />
        </div>
      ) : (
        <div className="mt-4 flex h-20 items-center border-t border-border/60 bg-secondary/25 px-5 text-sm text-muted-foreground lg:px-6">
          {t("noData")}
        </div>
      )}
    </div>
  );
}
