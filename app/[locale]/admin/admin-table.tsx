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
import { LuArrowDown, LuArrowUp, LuChevronsUpDown } from "react-icons/lu";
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

function SortIcon(props: { sort: "asc" | "desc" | false }) {
  const { sort } = props;
  if (sort === "asc")
    return <LuArrowUp aria-hidden="true" className="size-3.5 text-ring" />;
  if (sort === "desc")
    return <LuArrowDown aria-hidden="true" className="size-3.5 text-ring" />;
  return (
    <LuChevronsUpDown
      aria-hidden="true"
      className="size-3.5 opacity-40 transition-opacity group-hover/head:opacity-75"
    />
  );
}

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
          <TableRow
            key={headerGroup.id}
            className="border-border/70 hover:bg-transparent"
          >
            {headerGroup.headers.map((header) => {
              const { meta, enableSorting } = header.column.columnDef;
              const sort = header.column.getIsSorted();
              return (
                <TableHead
                  key={header.id}
                  aria-sort={
                    sort === "asc"
                      ? "ascending"
                      : sort === "desc"
                        ? "descending"
                        : undefined
                  }
                  className={cn(
                    "sticky top-0 z-10 h-12 bg-secondary/95 px-4 text-[0.6875rem] font-semibold tracking-[0.12em] whitespace-nowrap text-muted-foreground uppercase backdrop-blur-sm",
                    meta?.columnStyle,
                  )}
                >
                  {enableSorting ? (
                    <button
                      type="button"
                      className="group/head -mx-1 inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-1 py-1.5 uppercase transition-colors hover:text-foreground"
                      onClick={header.column.getToggleSortingHandler()}
                    >
                      <table.FlexRender header={header} />
                      <SortIcon sort={sort} />
                    </button>
                  ) : (
                    <span className="inline-flex items-center gap-1.5">
                      <table.FlexRender header={header} />
                    </span>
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
            className="h-14 cursor-pointer border-border/50 transition-colors hover:bg-secondary/50 focus-within:bg-secondary/50"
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
