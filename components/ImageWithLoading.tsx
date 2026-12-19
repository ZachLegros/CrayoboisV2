import Image, { type ImageProps } from "next/image";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { Skeleton } from "./ui/skeleton";

export type ImageWithLoadingProps = Omit<ImageProps, "loading"> & {
  className?: string;
  onLoad?: () => void;
};

export default function ImageWithLoading(props: ImageWithLoadingProps) {
  const { className, src, alt, onLoad, ...rest } = props;
  const [isLoaded, setIsLoaded] = useState(false);

  return (
    <div className={cn("relative overflow-hidden bg-muted/70", className)}>
      <Image
        src={src}
        alt={alt}
        {...rest}
        onLoad={() => {
          setIsLoaded(true);
          onLoad?.();
        }}
        loading="lazy"
        className={cn(
          "h-full w-full object-cover transition-opacity duration-700 ease-out",
          isLoaded ? "opacity-100" : "opacity-0",
        )}
      />
      {!isLoaded && <Skeleton className="absolute inset-0 rounded-none" />}
    </div>
  );
}
