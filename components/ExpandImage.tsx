import ImageWithLoading from "./ImageWithLoading";
import { Dialog, DialogContent, DialogTitle } from "./ui/dialog";

export default function ExpandImage(props: {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  src: string;
  alt: string;
}) {
  const { isOpen, onOpenChange, src, alt } = props;
  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent
        className="w-[min(90vw,80vh,36rem)] gap-0 overflow-hidden rounded-sm border-0 p-0"
        aria-describedby={undefined}
      >
        <ImageWithLoading
          src={src}
          alt={alt}
          width={500}
          height={500}
          className="aspect-square w-full"
          quality={90}
        />
        <DialogTitle className="px-5 py-4 font-display text-lg font-medium">
          {alt}
        </DialogTitle>
      </DialogContent>
    </Dialog>
  );
}
