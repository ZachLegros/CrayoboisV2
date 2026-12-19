"use client";

import type { Material } from "@prisma/client";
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

export default function MaterialsTable(props: { materials: Material[] }) {
  const { materials: materialsFromDb } = props;
  const { materials, setMaterials, updateMaterial } = useAdminStore();
  const { toast } = useToast();
  const t = useTranslations("admin");

  useEffect(() => {
    if (Object.keys(materials).length === 0) setMaterials(materialsFromDb);
  }, [materialsFromDb]);

  const tableDefinition = useMemo(() => {
    if (Object.keys(materials).length === 0) return { columns: [], data: [] };
    const columnHelper = createColumnHelper<
      typeof features,
      Pick<Material, "id" | "name" | "price" | "quantity" | "enabled" | "image">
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
                updateMaterial(props.row.original.id, "enabled", checked).then(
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

    const materialsArray = Object.keys(materials).map((materialId) => ({
      image: materials[materialId].image,
      name: materials[materialId].name,
      price: materials[materialId].price,
      quantity: materials[materialId].quantity,
      enabled: materials[materialId].enabled,
      id: materialId,
    }));

    return { columns, data: materialsArray };
  }, [materials, t, toast, updateMaterial]);

  return (
    <AdminTable
      columns={tableDefinition.columns}
      data={tableDefinition.data}
      href="/admin/materials"
      initialSort={{ id: "name", desc: false }}
    />
  );
}
