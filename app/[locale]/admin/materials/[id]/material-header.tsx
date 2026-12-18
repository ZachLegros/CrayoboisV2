"use client";

import { FaChevronLeft } from "react-icons/fa";
import { Button } from "@/components/ui/button";
import { useRouter } from "@/i18n/navigation";

export default function MaterialHeader() {
  const router = useRouter();

  return (
    <div>
      <Button onClick={() => router.push("/admin/materials")}>
        <FaChevronLeft className="mr-1" />
        Matériaux
      </Button>
    </div>
  );
}
