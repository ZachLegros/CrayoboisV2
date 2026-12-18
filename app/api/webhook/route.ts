import { completeCheckout, releaseCheckout } from "@/lib/checkout";
import Stripe from "stripe";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY as string);
const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET as string;

export async function POST(req: Request) {
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(
      await req.text(),
      req.headers.get("stripe-signature") ?? "",
      endpointSecret,
    );
  } catch (err) {
    return Response.json({ error: (err as Error).message }, { status: 400 });
  }

  try {
    if (event.type === "checkout.session.completed") {
      const { id, customer_details } = event.data.object;
      const address = customer_details?.address;
      // The customer has paid: a missing detail must not lose the order
      const order = await completeCheckout(id, {
        email: customer_details?.email ?? "",
        name: customer_details?.name ?? "",
        street: [address?.line1, address?.line2].filter(Boolean).join(", "),
        city: address?.city ?? "",
        state: address?.state ?? "",
        country: address?.country ?? "",
        zip: address?.postal_code ?? "",
      });
      console.log("Order created:", order.id);
    } else if (event.type === "checkout.session.expired") {
      await releaseCheckout(event.data.object.id);
    }
    return Response.json({ received: true });
  } catch (err) {
    // Stripe retries when the response is an error
    console.error(err);
    return Response.json({ error: (err as Error).message }, { status: 500 });
  }
}
