"use client";

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
    };
  }
}

async function loadRazorpayScript(): Promise<boolean> {
  if (typeof window === "undefined") return false;
  if (window.Razorpay) return true;

  return new Promise((resolve) => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export async function runPaymentCheckout(params: {
  purpose: "BOOKING" | "PASS";
  brandName: string;
  description: string;
  passengerName: string;
  passengerEmail: string;
  tripId?: string;
  kind?: string;
  payloadForVerify: Record<string, unknown>;
}): Promise<Record<string, unknown>> {
  const orderRes = await fetch("/api/payments/order", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      purpose: params.purpose,
      tripId: params.tripId,
      kind: params.kind,
    }),
  });
  const orderData = await orderRes.json();
  if (!orderRes.ok) {
    throw new Error(orderData.error || "Could not initialize payment.");
  }

  // Fallback when Razorpay keys are not configured yet
  if (orderData.mode === "demo") {
    const verifyRes = await fetch("/api/payments/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        purpose: params.purpose,
        ...params.payloadForVerify,
      }),
    });
    const verifyData = await verifyRes.json();
    if (!verifyRes.ok) {
      throw new Error(verifyData.error || "Checkout failed.");
    }
    return verifyData;
  }

  const loaded = await loadRazorpayScript();
  if (!loaded || !window.Razorpay) {
    throw new Error("Could not load Razorpay Checkout SDK.");
  }

  return new Promise((resolve, reject) => {
    const rzp = new window.Razorpay!({
      key: orderData.keyId,
      amount: orderData.order.amount,
      currency: orderData.order.currency,
      name: params.brandName,
      description: params.description,
      order_id: orderData.order.id,
      prefill: {
        name: params.passengerName,
        email: params.passengerEmail,
      },
      theme: { color: "#537fc4" },
      handler: async (response: {
        razorpay_order_id: string;
        razorpay_payment_id: string;
        razorpay_signature: string;
      }) => {
        try {
          const verifyRes = await fetch("/api/payments/verify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              purpose: params.purpose,
              ...params.payloadForVerify,
              ...response,
            }),
          });
          const verifyData = await verifyRes.json();
          if (!verifyRes.ok) {
            reject(new Error(verifyData.error || "Payment verification failed."));
            return;
          }
          resolve(verifyData);
        } catch (err) {
          reject(err);
        }
      },
    });
    rzp.open();
  });
}
