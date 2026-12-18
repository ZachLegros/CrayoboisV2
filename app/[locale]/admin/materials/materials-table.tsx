"use client";

import type { Material } from "@prisma/client";
import { createColumnHelper } from "@tanstack/react-table";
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
        header: () => "Image",
        cell: (props) => (
          <TableCell className="font-medium">
            <ImageWithLoading
              width={100}
              height={100}
              src={props.row.original.image}
              alt={props.row.original.name}
              className="rounded-md w-[75px] sm:w-[100px]"
            />
          </TableCell>
        ),
        meta: {
          columnStyle: "w-[75px] sm:w-[100px]",
        },
      }),
      columnHelper.accessor("name", {
        header: () => "Nom",
        cell: (props) => (
          <TableCell>
            <span className="line-clamp-3">{props.cell.renderValue()}</span>
          </TableCell>
        ),
        enableSorting: true,
      }),
      columnHelper.accessor("price", {
        header: () => "Prix",
        cell: (props) => <TableCell>{cad(props.getValue())}</TableCell>,
        enableSorting: true,
      }),
      columnHelper.accessor("quantity", {
        header: () => "Quantité",
        cell: (props) => (
          <TableCell
            className={cn(
              "text-right font-semibold",
              props.getValue() > 0 ? "text-foreground" : "text-red-500",
            )}
          >
            {props.getValue()}
          </TableCell>
        ),
        enableSorting: true,
        meta: {
          columnStyle: "text-right max-w-[120px]",
        },
      }),
      columnHelper.accessor("enabled", {
        header: () => "Activé",
        cell: (props) => (
          <TableCell className="text-right">
            <Switch
              checked={props.getValue()}
              onCheckedChange={(checked) => {
                updateMaterial(props.row.original.id, "enabled", checked).then(
                  (success) => {
                    if (!success) {
                      toast({
                        title: "Une erreur est survenue",
                        variant: "destructive",
                      });
                    }
                  },
                );
              }}
              onClick={(e) => e.stopPropagation()}
              className="border"
            />
          </TableCell>
        ),
        enableSorting: true,
        meta: {
          columnStyle: "text-right",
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
  }, [materials]);

  return (
    <AdminTable
      columns={tableDefinition.columns}
      data={tableDefinition.data}
      href="/admin/materials"
      initialSort={{ id: "name", desc: false }}
    />
  );
}
