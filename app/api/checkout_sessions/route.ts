import Stripe from "stripe";
import { getSessionUser } from "@/lib/auth";
import { productName } from "@/lib/catalog-names";
import { prepareCheckout, releaseCheckout, reserveCheckout } from "@/lib/checkout";
import { toCents } from "@/lib/pricing";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY as string);

const SESSION_MINUTES = 30;

const lineItem = (name: string, price: number, quantity = 1) => ({
  price_data: {
    currency: "cad",
    product_data: { name },
    unit_amount: toCents(price),
  },
  quantity,
});

const errorResponse = (err: unknown) => {
  console.error(err);
  return Response.json({ error: (err as Error).message }, { status: 500 });
};

const getSessionId = (req: Request) => {
  const sessionId = new URL(req.url).searchParams.get("session_id");
  if (!sessionId) throw new Error("missing_session_id");
  return sessionId;
};

export async function POST(req: Request) {
  try {
    const { cart, shippingId, locale } = await req.json();
    const { items, breakdown } = await prepareCheckout(cart, shippingId);
    // Signing in is optional
    const user = await getSessionUser();

    const expiresAt = new Date(Date.now() + SESSION_MINUTES * 60 * 1000 + 5000);
    const session = await stripe.checkout.sessions.create({
      ui_mode: "embedded_page",
      mode: "payment",
      allowed_payment_method_types: ["card"],
      // Stripe shows and charges the customer's own currency. The session, and so
      // the order, stay in CAD.
      adaptive_pricing: { enabled: true },
      billing_address_collection: "required",
      expires_at: Math.floor(expiresAt.getTime() / 1000),
      line_items: [
        ...items.map(({ product, quantity }) =>
          lineItem(productName(product, locale), product.price, quantity),
        ),
        lineItem("Shipping", breakdown.shipping),
      ],
      return_url: `${req.headers.get(
        "origin",
      )}/checkout?session_id={CHECKOUT_SESSION_ID}`,
    });

    try {
      await reserveCheckout({
        sid: session.id,
        expiresAt,
        userId: user?.id,
        items,
        breakdown,
      });
    } catch (err) {
      // Never leave a payable session without its reservation
      await stripe.checkout.sessions.expire(session.id);
      throw err;
    }

    return Response.json({
      clientSecret: session.client_secret,
      sessionId: session.id,
    });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function GET(req: Request) {
  try {
    const session = await stripe.checkout.sessions.retrieve(getSessionId(req));
    return Response.json({ status: session.status });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function DELETE(req: Request) {
  try {
    const session = await stripe.checkout.sessions.expire(getSessionId(req));
    await releaseCheckout(session.id);
    return Response.json({ status: session.status });
  } catch (err) {
    return errorResponse(err);
  }
}
