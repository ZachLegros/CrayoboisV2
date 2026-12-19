"use client";

import { EmbeddedCheckout, EmbeddedCheckoutProvider } from "@stripe/react-stripe-js";
import { loadStripe } from "@stripe/stripe-js";
import { useLocale, useTranslations } from "next-intl";
import { type ReactNode, useEffect, useState } from "react";
import {
  LuArrowLeft,
  LuCircleAlert,
  LuCircleCheckBig,
  LuLifeBuoy,
  LuLockKeyhole,
} from "react-icons/lu";
import { LatheRings } from "@/components/LatheRings";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { useToast } from "@/components/ui/use-toast";
import { Link, useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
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
  const locale = useLocale();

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
              locale,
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
      <Message
        tone="success"
        kicker={t("thankYouKicker")}
        title={t("thankYou")}
        text={t("confirmationEmail")}
        icon={<LuCircleCheckBig className="size-9" strokeWidth={1.8} />}
      >
        <Button variant="cedar" size="lg" className="gap-2" asChild>
          <Link href="/">{t("keepBrowsing")}</Link>
        </Button>
        <Link
          href="/contact"
          className="inline-flex items-center gap-2 text-sm font-semibold text-ring underline decoration-ring/40 decoration-2 underline-offset-4 hover:decoration-ring"
        >
          <LuLifeBuoy className="size-4" />
          {t("successHelp")}
        </Link>
      </Message>
    );

  if (error)
    return (
      <Message
        tone="error"
        kicker={t("errorKicker")}
        title={t("error")}
        text={t.rich("errorMessage", {
          contactLink: (chunks) => (
            <Link
              href="/contact"
              className="font-semibold text-ring underline decoration-ring decoration-2 underline-offset-4 hover:text-ring/80"
            >
              {chunks}
            </Link>
          ),
        })}
        icon={<LuCircleAlert className="size-9" strokeWidth={1.8} />}
      >
        <Button variant="cedar" size="lg" className="gap-2" asChild>
          <Link href="/cart">
            <LuArrowLeft className="size-4" />
            {t("backToCart")}
          </Link>
        </Button>
      </Message>
    );

  if (sessionId || !clientSecret)
    return (
      <div className="shell flex flex-auto flex-col items-center justify-center py-16 lg:py-24">
        <div
          role="status"
          aria-live="polite"
          className="panel relative isolate flex w-full max-w-md flex-col items-center overflow-hidden rounded-[2rem] px-8 py-14 text-center"
        >
          <div className="texture-grain pointer-events-none absolute inset-0 -z-10 opacity-[0.07] mix-blend-multiply" />
          <LatheRings className="absolute top-1/2 left-1/2 -z-10 size-96 -translate-x-1/2 -translate-y-1/2 text-amber/30" />
          <div className="flex size-16 items-center justify-center rounded-full border border-ring/25 bg-cream text-ring">
            <Spinner className="size-7" />
          </div>
          <p className="kicker mt-6">{t("kicker")}</p>
          <p className="mt-2 font-display text-2xl leading-snug font-medium">
            {sessionId ? t("verifying") : t("creatingSession")}
          </p>
          <p className="mt-3 max-w-xs text-sm leading-relaxed text-muted-foreground">
            {t("loadingNote")}
          </p>
        </div>
      </div>
    );

  return (
    <div className="shell py-10 lg:py-14">
      <div className="mx-auto max-w-5xl">
        <div className="flex flex-col items-center gap-2 text-center">
          <p className="kicker">{t("kicker")}</p>
          <h1 className="font-display text-3xl font-medium tracking-[-0.02em] lg:text-4xl">
            {t("title")}
          </h1>
          <p className="inline-flex items-center gap-2 text-sm text-muted-foreground">
            <LuLockKeyhole className="size-4 text-ring" />
            {t("securedBy")}
          </p>
        </div>
        <div className="panel mt-8 rounded-3xl p-3 sm:p-5 lg:p-6">
          {/* Stripe's form is always light */}
          <div
            id="checkout"
            className="min-h-[30rem] overflow-hidden rounded-2xl border border-border/60 bg-white p-2 sm:p-3"
          >
            <EmbeddedCheckoutProvider
              stripe={stripePromise}
              options={{ clientSecret }}
            >
              <EmbeddedCheckout />
            </EmbeddedCheckoutProvider>
          </div>
        </div>
      </div>
    </div>
  );
}

function Message(props: {
  kicker: string;
  title: string;
  text: ReactNode;
  icon: ReactNode;
  tone: "success" | "error";
  children: ReactNode;
}) {
  const { kicker, title, text, icon, tone, children } = props;
  return (
    <div className="shell flex flex-auto items-center justify-center py-14 lg:py-24">
      <div className="panel relative isolate flex w-full max-w-2xl flex-col items-center overflow-hidden rounded-[2rem] px-6 py-14 text-center sm:px-12 sm:py-16">
        <div className="texture-grain pointer-events-none absolute inset-0 -z-10 opacity-[0.07] mix-blend-multiply" />
        <LatheRings
          className={cn(
            "absolute top-1/2 left-1/2 -z-10 size-[30rem] -translate-x-1/2 -translate-y-1/2",
            tone === "success" ? "text-amber/35" : "text-destructive/15",
          )}
        />
        <div
          className={cn(
            "flex size-20 items-center justify-center rounded-full border shadow-[0_18px_36px_-24px_rgb(56_36_16/0.6)]",
            tone === "success"
              ? "border-moss/25 bg-moss text-white"
              : "border-destructive/25 bg-destructive-faded text-destructive-faded-foreground",
          )}
        >
          {icon}
        </div>
        <p className="kicker mt-7">{kicker}</p>
        <h1 className="mt-3 max-w-lg font-display text-[clamp(2rem,4vw,3.25rem)] leading-[1.05] font-medium tracking-[-0.025em]">
          {title}
        </h1>
        <p className="mt-4 max-w-md text-lg leading-relaxed text-muted-foreground">
          {text}
        </p>
        <div className="mt-8 flex flex-col items-center gap-4 sm:flex-row">
          {children}
        </div>
      </div>
    </div>
  );
}
