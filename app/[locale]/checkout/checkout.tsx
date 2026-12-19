"use client";

import { EmbeddedCheckout, EmbeddedCheckoutProvider } from "@stripe/react-stripe-js";
import { loadStripe } from "@stripe/stripe-js";
import { useTranslations } from "next-intl";
import { type ReactNode, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { useToast } from "@/components/ui/use-toast";
import { Link, useRouter } from "@/i18n/navigation";
import { useCartStore } from "../cart/store";

const stripePromise = loadStripe(
  process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY as string,
);

const destroyCheckoutSession = async (sessionIdSearchParam?: string) => {
  // Destroy checkout session
  const storedSessionId = localStorage.getItem("checkout_session_id");
  if (sessionIdSearchParam === undefined && storedSessionId) {
    fetch(`/api/checkout_sessions?session_id=${storedSessionId}`, {
      method: "DELETE",
    }).then(() => localStorage.removeItem("checkout_session_id"));
  }
};

export default function Checkout(props: { sessionId?: string }) {
  const { sessionId } = props;
  const router = useRouter();
  const { toast } = useToast();
  const { cart, cartState } = useCartStore();
  const [clientSecret, setClientSecret] = useState("");
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState(false);
  const t = useTranslations("checkout");
  const tToast = useTranslations("toast");

  useEffect(() => {
    const handleErrors = (error: string) => {
      if (error === "cart_is_empty") {
        toast({ title: tToast("cartEmpty") });
      } else if (error === "cart_out_of_sync") {
        cart.sync({ force: true });
        toast({
          title: tToast("productsUnavailable"),
          variant: "destructive",
        });
      } else {
        toast({
          title: tToast("unexpectedError"),
          variant: "destructive",
        });
        console.error(error);
      }
    };

    // Clean up last checkout session if any
    destroyCheckoutSession(sessionId);

    const fetchCheckoutSessions = async () => {
      try {
        if (
          cartState.items.length > 0 &&
          cartState.shipping &&
          !sessionId &&
          !clientSecret
        ) {
          const res = await fetch("/api/checkout_sessions", {
            method: "POST",
            body: JSON.stringify({
              cart: cartState.items,
              shippingId: cartState.shipping.id,
            }),
            credentials: "same-origin",
          });
          const data = await res.json();
          if (res.status === 200) {
            setClientSecret(data.clientSecret);
            localStorage.setItem("checkout_session_id", data.sessionId);
          } else {
            // cart out of sync or empty
            handleErrors(data.error);
            router.push("/cart");
          }
        } else if (sessionId) {
          const res = await fetch(`/api/checkout_sessions?session_id=${sessionId}`, {
            method: "GET",
          });
          const data = await res.json();
          if (data.status === "complete") {
            cart.clear();
            setSuccess(true);
          } else {
            // transaction failed or unexpected error
            setError(true);
          }
        } else {
          // cart is empty or shipping method is undefined
          router.push("/cart");
        }
      } catch (err) {
        handleErrors((err as Error).message);
        console.error(err);
        router.push("/cart");
      }
    };

    fetchCheckoutSessions();

    return () => {
      destroyCheckoutSession(sessionId);
    };
  }, []);

  if (success)
    return (
      <Message title={t("thankYou")} text={t("confirmationEmail")}>
        <Button size="lg" asChild>
          <Link href="/">{t("keepBrowsing")}</Link>
        </Button>
      </Message>
    );

  if (error)
    return (
      <Message
        title={t("error")}
        text={t.rich("errorMessage", {
          contactLink: (chunks) => (
            <Link
              href="/contact"
              className="underline decoration-ring decoration-2 underline-offset-4"
            >
              {chunks}
            </Link>
          ),
        })}
      >
        <Button size="lg" asChild>
          <Link href="/cart">{t("backToCart")}</Link>
        </Button>
      </Message>
    );

  if (sessionId || !clientSecret)
    return (
      <div className="shell flex flex-auto flex-col items-center justify-center gap-5 py-20">
        <Spinner className="size-10" />
        {!sessionId && <p className="text-lg">{t("creatingSession")}</p>}
      </div>
    );

  return (
    <div className="shell py-8">
      <h1 className="sr-only">{t("title")}</h1>
      {/* Stripe's form is always light */}
      <div id="checkout" className="overflow-hidden rounded-2xl bg-white p-3">
        <EmbeddedCheckoutProvider stripe={stripePromise} options={{ clientSecret }}>
          <EmbeddedCheckout />
        </EmbeddedCheckoutProvider>
      </div>
    </div>
  );
}

function Message(props: { title: string; text: ReactNode; children: ReactNode }) {
  const { title, text, children } = props;
  return (
    <div className="shell py-12 lg:py-20">
      <h1 className="max-w-3xl font-display text-4xl font-medium lg:text-5xl">
        {title}
      </h1>
      <p className="mt-4 max-w-prose text-lg">{text}</p>
      <div className="mt-8">{children}</div>
    </div>
  );
}
