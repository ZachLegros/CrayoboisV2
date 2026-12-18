"use client";

import {
  type ColumnDef,
  createSortedRowModel,
  metaHelper,
  rowSortingFeature,
  sortFn_alphanumeric,
  sortFn_datetime,
  sortFn_text,
  tableFeatures,
  useTable,
} from "@tanstack/react-table";
import { Fragment } from "react";
import SortToggle from "@/components/SortToggle";
import {
  Table,
  TableBody,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

export const features = tableFeatures({
  columnMeta: metaHelper<{ columnStyle: string }>(),
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
  sortFns: {
    alphanumeric: sortFn_alphanumeric,
    datetime: sortFn_datetime,
    text: sortFn_text,
  },
});

// Each column's cell renders its own <TableCell>. Columns and data must be memoized.
export default function AdminTable<T extends { id: string }>(props: {
  columns: ColumnDef<typeof features, T, any>[];
  data: T[];
  // Rows open `${href}/${id}`
  href: string;
  initialSort: { id: string; desc: boolean };
}) {
  const { columns, data, href, initialSort } = props;
  const router = useRouter();
  const table = useTable({
    features,
    columns,
    data,
    initialState: { sorting: [initialSort] },
  });

  return (
    <Table>
      <TableHeader>
        {table.getHeaderGroups().map((headerGroup) => (
          <TableRow key={headerGroup.id}>
            {headerGroup.headers.map((header) => {
              const { meta, enableSorting } = header.column.columnDef;
              return (
                <TableHead
                  key={header.id}
                  className={cn(
                    meta?.columnStyle,
                    enableSorting && "cursor-pointer",
                  )}
                  onClick={
                    enableSorting
                      ? header.column.getToggleSortingHandler()
                      : undefined
                  }
                >
                  <table.FlexRender header={header} />
                  {enableSorting && (
                    <SortToggle
                      sort={header.column.getIsSorted()}
                      className="ml-1"
                    />
                  )}
                </TableHead>
              );
            })}
          </TableRow>
        ))}
      </TableHeader>
      <TableBody>
        {table.getRowModel().rows.map((row) => (
          <TableRow
            className="h-12 cursor-pointer"
            key={row.original.id}
            onClick={() => router.push(`${href}/${row.original.id}`)}
          >
            {row.getAllCells().map((cell) => (
              <Fragment key={cell.id}>
                <table.FlexRender cell={cell} />
              </Fragment>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
