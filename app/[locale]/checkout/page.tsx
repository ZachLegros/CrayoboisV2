import { Suspense } from "react";
import Checkout from "./checkout";

export default async function CheckoutPage({
  searchParams,
}: {
  searchParams: Promise<{ session_id?: string }>;
}) {
  const { session_id } = await searchParams;

  return (
    <Suspense>
      <Checkout sessionId={session_id} />
    </Suspense>
  );
}
