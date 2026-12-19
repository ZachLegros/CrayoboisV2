"use client";

import type { Product } from "@prisma/client";
import { createColumnHelper } from "@tanstack/react-table";
import { useTranslations } from "next-intl";
import { useEffect, useMemo } from "react";
import ImageWithLoading from "@/components/ImageWithLoading";
import { TableCell } from "@/components/ui/table";
import { cad } from "@/lib/currencyFormatter";
import { cn } from "@/lib/utils";
import AdminTable, { type features } from "../admin-table";
import useAdminStore from "../store";

export default function ProductsTable(props: { products: Product[] }) {
  const { products: productsFromDb } = props;
  const { products, setProducts } = useAdminStore();
  const t = useTranslations("admin");

  useEffect(() => {
    if (Object.keys(products).length === 0) setProducts(productsFromDb);
  }, [productsFromDb]);

  const tableDefinition = useMemo(() => {
    if (Object.keys(products).length === 0) return { columns: [], data: [] };
    const columnHelper = createColumnHelper<
      typeof features,
      Pick<Product, "id" | "name" | "price" | "quantity" | "image">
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
      columnHelper.accessor("price", {
        header: () => t("price"),
        cell: (props) => (
          <TableCell className="text-right tabular-nums">
            {cad(props.getValue())}
          </TableCell>
        ),
        enableSorting: true,
        meta: {
          columnStyle: "text-right w-[8rem]",
        },
      }),
    ]);

    const productsArray = Object.keys(products).map((productId) => ({
      image: products[productId].image,
      name: products[productId].name,
      price: products[productId].price,
      quantity: products[productId].quantity,
      id: productId,
    }));

    return { columns, data: productsArray };
  }, [products, t]);

  return (
    <AdminTable
      columns={tableDefinition.columns}
      data={tableDefinition.data}
      href="/admin/products"
      initialSort={{ id: "name", desc: false }}
    />
  );
}
