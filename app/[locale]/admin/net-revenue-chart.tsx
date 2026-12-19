"use client";

import type { ClientOrder } from "@prisma/client";
import type { ApexOptions } from "apexcharts";
import { useTranslations } from "next-intl";
import { useEffect, useMemo } from "react";
import { LuChartLine } from "react-icons/lu";
import Stat from "@/components/Stat";
import { cad, cadPrecision } from "@/lib/currencyFormatter";
import { useMediaQuery } from "@/lib/hooks";
import { gtMd } from "@/lib/mediaQueries";
import { dayjs, getNetAmount } from "@/lib/utils";
import Chart from "./chart";
import { chartBg, chartMuted, chartPrimary, chartSecondary } from "./common";
import useAdminStore from "./store";

export default function NetRevenueChart(props: { orders: ClientOrder[] }) {
  const { orders } = props;
  const { setOrders } = useAdminStore();
  const showChartLabels = useMediaQuery(gtMd) ?? false;
  const t = useTranslations("admin");

  const revenueSeries = useMemo(() => {
    const x = orders.map((order) => dayjs(order.created_at).valueOf());
    const y: number[] = [];
    for (let i = 0; i < orders.length; i++) {
      if (i === 0) {
        y.push(cadPrecision(getNetAmount(orders[i])));
      } else {
        y.push(cadPrecision(getNetAmount(orders[i]) + y[i - 1]));
      }
    }
    return { x, y };
  }, [orders]);

  const shipping = useMemo(() => {
    return orders.reduce((acc, order) => acc + order.shipping, 0);
  }, [orders]);

  const taxes = useMemo(() => {
    return orders.reduce((acc, order) => acc + order.tax, 0);
  }, [orders]);

  const options: ApexOptions = useMemo(() => {
    return {
      chart: {
        background: chartBg,
        foreColor: chartMuted,
        fontFamily: "inherit",
        toolbar: { show: false },
        zoom: { enabled: false },
      },
      theme: {
        mode: "light",
      },
      colors: [chartPrimary],
      dataLabels: {
        enabled: false,
      },
      stroke: {
        curve: "smooth",
        colors: [chartPrimary],
        width: 2.5,
      },
      fill: {
        type: "gradient",
        gradient: {
          shadeIntensity: 0,
          opacityFrom: 0.26,
          opacityTo: 0,
          stops: [0, 95, 100],
          colorStops: [
            [
              { offset: 0, color: chartPrimary, opacity: 0.28 },
              { offset: 100, color: chartPrimary, opacity: 0 },
            ],
          ],
        },
      },
      markers: {
        size: 0,
        strokeColors: "#fbf7ef",
        strokeWidth: 2,
        hover: { size: 5 },
      },
      grid: {
        borderColor: chartSecondary,
        strokeDashArray: 0,
        xaxis: {
          lines: {
            show: false,
          },
        },
        padding: {
          top: 4,
          right: 8,
          left: showChartLabels ? 4 : 0,
          bottom: 0,
        },
      },
      xaxis: {
        crosshairs: {
          show: true,
          stroke: {
            color: chartSecondary,
            width: 1,
            dashArray: 4,
          },
        },
        axisBorder: {
          show: false,
        },
        axisTicks: {
          show: false,
        },
        type: "datetime",
        labels: {
          formatter: (value) => dayjs(Number(value)).format("D MMM YYYY"),
          show: showChartLabels,
          style: {
            colors: chartMuted,
            fontSize: "12px",
            fontFamily: "inherit",
          },
        },
        tooltip: {
          enabled: false,
        },
      },
      yaxis: {
        labels: {
          formatter: (value) => cad(value),
          show: showChartLabels,
          style: {
            colors: chartMuted,
            fontSize: "12px",
            fontFamily: "inherit",
          },
        },
      },
      tooltip: {
        theme: "light",
        style: {
          fontFamily: "inherit",
          fontSize: "12px",
        },
      },
      noData: {
        text: t("noData"),
        style: {
          color: chartMuted,
          fontSize: "14px",
          fontFamily: "inherit",
        },
      },
    };
  }, [showChartLabels, t]);

  const series: ApexOptions["series"] = useMemo(() => {
    return [
      {
        name: t("netRevenue"),
        data: revenueSeries.x.map((x, i) => ({ x, y: revenueSeries.y[i] })),
        color: chartPrimary,
      },
    ];
  }, [revenueSeries, t]);

  useEffect(() => {
    setOrders(orders);
  }, [orders]);

  const netTotal = revenueSeries.y[revenueSeries.y.length - 1] ?? 0;
  const hasOrders = orders.length > 0;

  return (
    <section className="flex min-w-0 flex-col overflow-hidden rounded-3xl border border-border/70 bg-card/85 shadow-[0_24px_50px_-38px_rgb(56_36_16/0.45)]">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border/70 p-5 lg:p-7">
        <div className="flex flex-wrap items-start gap-x-10 gap-y-5">
          <Stat name={t("netRevenue")} value={cad(netTotal)} />
          {taxes > 0 && <Stat name={t("taxes")} value={cad(taxes)} />}
          <Stat name={t("shipping")} value={cad(shipping)} />
        </div>
        <div className="hidden items-center gap-2 text-sm text-muted-foreground lg:flex">
          <span className="flex size-8 items-center justify-center rounded-full bg-amber/15 text-ring">
            <LuChartLine className="size-4" aria-hidden="true" />
          </span>
          {t("revenueHint")}
        </div>
      </div>

      <div className="relative h-72 w-full px-2 pt-5 pb-3 lg:h-96 lg:px-4">
        {hasOrders ? (
          <Chart
            options={options}
            series={series}
            type="area"
            height="100%"
            width="100%"
          />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-2 px-6 text-center">
            <span className="flex size-12 items-center justify-center rounded-full bg-amber/15 text-ring">
              <LuChartLine className="size-5" aria-hidden="true" />
            </span>
            <p className="font-display text-xl font-medium text-foreground">
              {t("noData")}
            </p>
            <p className="max-w-sm text-sm text-muted-foreground">
              {t("noDataHint")}
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
