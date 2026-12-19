"use client";

import type { Hardware } from "@prisma/client";
import { createColumnHelper } from "@tanstack/react-table";
import { useTranslations } from "next-intl";
import { useEffect, useMemo } from "react";
import ImageWithLoading from "@/components/ImageWithLoading";
import { Switch } from "@/components/ui/switch";
import { TableCell } from "@/components/ui/table";
import { useToast } from "@/components/ui/use-toast";
import { cad } from "@/lib/currencyFormatter";
import { cn } from "@/lib/utils";
import AdminTable, { type features } from "../admin-table";
import useAdminStore from "../store";

export default function HardwaresTable(props: { hardwares: Hardware[] }) {
  const { hardwares: hardwaresFromDb } = props;
  const { hardwares, setHardwares, updateHardware } = useAdminStore();
  const { toast } = useToast();
  const t = useTranslations("admin");

  useEffect(() => {
    if (Object.keys(hardwares).length === 0) setHardwares(hardwaresFromDb);
  }, [hardwaresFromDb]);

  const tableDefinition = useMemo(() => {
    if (Object.keys(hardwares).length === 0) return { columns: [], data: [] };
    const columnHelper = createColumnHelper<
      typeof features,
      Pick<
        Hardware,
        "id" | "name" | "price" | "quantity" | "enabled" | "image" | "color"
      >
    >();
    const columns = columnHelper.columns([
      columnHelper.accessor("image", {
        header: () => t("image"),
        cell: (props) => (
          <TableCell className="py-2">
            <ImageWithLoading
              width={100}
              height={100}
              src={props.row.original.image}
              alt={props.row.original.name}
              className="size-12 rounded-xl border border-border/60 bg-card"
            />
          </TableCell>
        ),
        meta: {
          columnStyle: "w-[4.5rem]",
        },
      }),
      columnHelper.accessor("name", {
        header: () => t("name"),
        cell: (props) => (
          <TableCell>
            <span className="line-clamp-2 font-medium text-foreground">
              {props.cell.renderValue()}
            </span>
          </TableCell>
        ),
        enableSorting: true,
      }),
      columnHelper.accessor("color", {
        header: () => t("color"),
        cell: (props) => (
          <TableCell className="text-muted-foreground">
            {props.cell.renderValue()}
          </TableCell>
        ),
        enableSorting: true,
      }),
      columnHelper.accessor("price", {
        header: () => t("price"),
        cell: (props) => (
          <TableCell className="tabular-nums">{cad(props.getValue())}</TableCell>
        ),
        enableSorting: true,
      }),
      columnHelper.accessor("quantity", {
        header: () => t("quantity"),
        cell: (props) => (
          <TableCell
            className={cn(
              "text-right font-semibold tabular-nums",
              props.getValue() > 0 ? "text-foreground" : "text-destructive",
            )}
          >
            {props.getValue()}
          </TableCell>
        ),
        enableSorting: true,
        meta: {
          columnStyle: "text-right w-[7rem]",
        },
      }),
      columnHelper.accessor("enabled", {
        header: () => t("enabled"),
        cell: (props) => (
          <TableCell className="text-right">
            <Switch
              aria-label={t("enabled")}
              checked={props.getValue()}
              onCheckedChange={(checked) => {
                updateHardware(props.row.original.id, "enabled", checked).then(
                  (success) => {
                    if (!success) {
                      toast({
                        title: t("errorGeneric"),
                        variant: "destructive",
                      });
                    }
                  },
                );
              }}
              onClick={(e) => e.stopPropagation()}
            />
          </TableCell>
        ),
        enableSorting: true,
        meta: {
          columnStyle: "text-right w-[6rem]",
        },
      }),
    ]);

    const hardwaresArray = Object.keys(hardwares).map((hardwareId) => ({
      image: hardwares[hardwareId].image,
      name: hardwares[hardwareId].name,
      color: hardwares[hardwareId].color,
      price: hardwares[hardwareId].price,
      quantity: hardwares[hardwareId].quantity,
      enabled: hardwares[hardwareId].enabled,
      id: hardwareId,
    }));

    return { columns, data: hardwaresArray };
  }, [hardwares, t, toast, updateHardware]);

  return (
    <AdminTable
      columns={tableDefinition.columns}
      data={tableDefinition.data}
      href="/admin/hardwares"
      initialSort={{ id: "name", desc: false }}
    />
  );
}
