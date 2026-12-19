import { LatheRings } from "@/components/LatheRings";
import type { DbProduct } from "@/lib/productUtils";
import { isCustomProductWithComponents, isProduct } from "@/lib/productUtils";
import { cn } from "@/lib/utils";
import ImageWithLoading from "./ImageWithLoading";
import { getGrainUrl } from "./pen/grain";
import Pen from "./pen/Pen";

// A photo for ready-made products, a preview for custom ones
export default function ProductThumb(props: {
  product: DbProduct;
  className?: string;
}) {
  const { product, className } = props;
  const boxStyle = cn(
    "aspect-[3/2] shrink-0 overflow-hidden rounded-2xl",
    className,
  );

  if (isCustomProductWithComponents(product)) {
    const { material, hardware } = product;
    return (
      <div
        className={cn(
          "relative flex items-center justify-center border border-border/60 bg-gradient-to-br from-card via-card to-secondary/70",
          boxStyle,
        )}
      >
        <LatheRings className="absolute -right-10 -bottom-16 size-56 text-ring/25" />
        <Pen
          grain={getGrainUrl(material.image, "small")}
          hardware={hardware}
          className="relative z-10 w-[96%] shrink-0 -rotate-[28deg] drop-shadow-[0_14px_12px_rgb(56_36_16/0.25)]"
        />
      </div>
    );
  }
  if (isProduct(product))
    return (
      <ImageWithLoading
        width={300}
        height={300}
        src={product.image}
        alt=""
        className={boxStyle}
      />
    );
  return <div className={cn("bg-muted", boxStyle)} />;
}
