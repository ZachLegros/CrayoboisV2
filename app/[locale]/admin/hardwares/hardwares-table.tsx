"use client";

import type { Hardware } from "@prisma/client";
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

export default function HardwaresTable(props: { hardwares: Hardware[] }) {
  const { hardwares: hardwaresFromDb } = props;
  const { hardwares, setHardwares, updateHardware } = useAdminStore();
  const { toast } = useToast();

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
      columnHelper.accessor("color", {
        header: () => "Couleur",
        cell: (props) => <TableCell>{props.cell.renderValue()}</TableCell>,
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
                updateHardware(props.row.original.id, "enabled", checked).then(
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

    const hardwaresArray = Object.keys(hardwares).map((materialId) => ({
      image: hardwares[materialId].image,
      name: hardwares[materialId].name,
      color: hardwares[materialId].color,
      price: hardwares[materialId].price,
      quantity: hardwares[materialId].quantity,
      enabled: hardwares[materialId].enabled,
      id: materialId,
    }));

    return { columns, data: hardwaresArray };
  }, [hardwares]);

  return (
    <AdminTable
      columns={tableDefinition.columns}
      data={tableDefinition.data}
      href="/admin/hardwares"
      initialSort={{ id: "name", desc: false }}
    />
  );
}
