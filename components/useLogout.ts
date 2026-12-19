"use client";

import { useCartStore } from "@/app/[locale]/cart/store";
import { useUserStore } from "@/app/user-store";
import { useRouter } from "@/i18n/navigation";

export function useLogout() {
  const router = useRouter();
  const { signOut } = useUserStore();
  const { cart } = useCartStore();

  return async () => {
    await signOut();
    cart.clear();
    router.push("/");
  };
}
