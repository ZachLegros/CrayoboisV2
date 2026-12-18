"use client";

import { FaChevronLeft } from "react-icons/fa";
import { Button } from "@/components/ui/button";
import { useRouter } from "@/i18n/navigation";

export default function ProductHeader() {
  const router = useRouter();

  return (
    <div>
      <Button onClick={() => router.push("/admin/products")}>
        <FaChevronLeft className="mr-1" />
        Produits
      </Button>
    </div>
  );
}
