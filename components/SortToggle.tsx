import { TiArrowSortedDown, TiArrowSortedUp, TiArrowUnsorted } from "react-icons/ti";

export default function SortToggle(props: {
  sort: "asc" | "desc" | false;
  className?: string;
}) {
  const { sort, className } = props;
  return (
    <span className={className}>
      {sort ? (
        sort === "desc" ? (
          <TiArrowSortedDown className="inline-block" />
        ) : (
          <TiArrowSortedUp className="inline-block" />
        )
      ) : (
        <TiArrowUnsorted className="inline-block" />
      )}
    </span>
  );
}
