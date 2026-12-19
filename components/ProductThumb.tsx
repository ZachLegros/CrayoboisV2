import type { DbProduct } from "@/lib/productUtils";
import { isCustomProductWithComponents, isProduct } from "@/lib/productUtils";
import { cn } from "@/lib/utils";
import ImageWithLoading from "./ImageWithLoading";
import { getGrainUrl } from "./pen/grain";
import { findPenModel, getFinish } from "./pen/models";
import Pen from "./pen/Pen";

// A photo for ready-made products, a drawing for custom ones
export default function ProductThumb(props: {
  product: DbProduct;
  className?: string;
}) {
  const { product, className } = props;
  const boxStyle = cn("aspect-[3/2] shrink-0 overflow-hidden rounded-sm", className);

  if (isCustomProductWithComponents(product)) {
    const { material, hardware } = product;
    return (
      <div className={cn("flex items-center justify-center bg-card", boxStyle)}>
        <Pen
          grain={getGrainUrl(material.image)}
          model={findPenModel(hardware.name)}
          finish={getFinish(hardware.color)}
          className="w-[98%] shrink-0 -rotate-[28deg]"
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
        quality={80}
        className={boxStyle}
      />
    );
  return <div className={cn("bg-card", boxStyle)} />;
}
