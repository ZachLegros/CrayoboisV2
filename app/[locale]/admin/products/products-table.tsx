"use client";

import type { Product } from "@prisma/client";
import { createColumnHelper } from "@tanstack/react-table";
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
          columnStyle: "text-right",
        },
      }),
      columnHelper.accessor("price", {
        header: () => "Prix",
        cell: (props) => (
          <TableCell className="text-right">{cad(props.getValue())}</TableCell>
        ),
        enableSorting: true,
        meta: {
          columnStyle: "text-right",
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
  }, [products]);

  return (
    <AdminTable
      columns={tableDefinition.columns}
      data={tableDefinition.data}
      href="/admin/products"
      initialSort={{ id: "name", desc: false }}
    />
  );
}
