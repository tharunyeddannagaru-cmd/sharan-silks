"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Script from "next/script";
import { CheckCircle2, CreditCard, Lock, ShieldCheck } from "lucide-react";
import { formatINR, type Address, type Product } from "@/lib/types/database";
import { useStore } from "@/components/shared/StoreProvider";

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
      on: (event: string, cb: (resp: unknown) => void) => void;
    };
  }
}

interface CartItemRow {
  id: string;
  product_id: string;
  variant_id: string | null;
  quantity: number;
  products: Product;
}

export default function CheckoutPage() {
  const { refreshCounts, showToast } = useStore();
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<CartItemRow[]>([]);
  const [appliedCoupon, setAppliedCoupon] = useState<string | null>(null);
  const [pricing, setPricing] = useState<{
    subtotal: number;
    discountAmount: number;
    shippingAmount: number;
    taxAmount: number;
    totalAmount: number;
  } | null>(null);

  const [savedAddresses, setSavedAddresses] = useState<Address[]>([]);
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [addressLine1, setAddressLine1] = useState("");
  const [addressLine2, setAddressLine2] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [sameAsShipping, setSameAsShipping] = useState(true);
  const [billingLine1, setBillingLine1] = useState("");
  const [billingCity, setBillingCity] = useState("");
  const [billingState, setBillingState] = useState("");
  const [billingPostal, setBillingPostal] = useState("");

  const [deliveryOption, setDeliveryOption] = useState<"standard" | "express" | "boutique_pickup">(
    "standard"
  );
  const paymentMethod = "razorpay" as const;
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<{
    orderId: string;
    orderNumber: string;
    invoiceNumber: string;
    totalAmount: number;
    paymentMethod: string;
  } | null>(null);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const [cartRes, addrRes] = await Promise.all([
          fetch(`/api/cart?delivery=${deliveryOption}`),
          fetch("/api/account/addresses"),
        ]);
        if (cartRes.ok) {
          const cartData = (await cartRes.json()) as {
            items?: CartItemRow[];
            pricing?: typeof pricing;
            appliedCouponCode?: string | null;
          };
          setItems(cartData.items ?? []);
          setPricing(cartData.pricing ?? null);
          setAppliedCoupon(cartData.appliedCouponCode ?? null);
        }
        if (addrRes.ok) {
          const addrData = (await addrRes.json()) as { addresses?: Address[] };
          const list = addrData.addresses ?? [];
          setSavedAddresses(list);
          const def = list.find((a) => a.is_default_shipping) ?? list[0];
          if (def) {
            setCustomerName(def.recipient_name);
            setCustomerPhone(def.phone);
            setAddressLine1(def.address_line1);
            setAddressLine2(def.address_line2 ?? "");
            setCity(def.city);
            setState(def.state);
            setPostalCode(def.postal_code);
          }
        }
      } finally {
        setLoading(false);
      }
    }
    void load();
  }, [deliveryOption]);

  function applySavedAddress(addr: Address) {
    setCustomerName(addr.recipient_name);
    setCustomerPhone(addr.phone);
    setAddressLine1(addr.address_line1);
    setAddressLine2(addr.address_line2 ?? "");
    setCity(addr.city);
    setState(addr.state);
    setPostalCode(addr.postal_code);
  }

  async function handleCheckout(e: React.FormEvent) {
    e.preventDefault();
    if (!items.length) return;
    setSubmitting(true);

    const shippingAddress = {
      recipient_name: customerName,
      phone: customerPhone,
      address_line1: addressLine1,
      address_line2: addressLine2,
      city,
      state,
      postal_code: postalCode,
      country: "India",
    };

    const billingAddress = sameAsShipping
      ? shippingAddress
      : {
          recipient_name: customerName,
          phone: customerPhone,
          address_line1: billingLine1 || addressLine1,
          address_line2: "",
          city: billingCity || city,
          state: billingState || state,
          postal_code: billingPostal || postalCode,
          country: "India",
        };

    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName,
          customerEmail,
          customerPhone,
          shippingAddress,
          billingAddress,
          deliveryOption,
          paymentMethod,
          couponCode: appliedCoupon,
          notes,
          items: items.map((i) => ({
            productId: i.product_id,
            variantId: i.variant_id,
            quantity: i.quantity,
          })),
        }),
      });

      const data = (await res.json()) as {
        error?: string;
        orderId?: string;
        orderNumber?: string;
        invoiceNumber?: string;
        paymentMethod?: "razorpay" | "cod";
        razorpayOrderId?: string;
        razorpayKeyId?: string;
        amountPaise?: number;
        totalAmount?: number;
      };

      if (!res.ok) {
        showToast(data.error || "Unable to initiate order.", "error");
        setSubmitting(false);
        return;
      }

      if (data.paymentMethod === "cod") {
        await refreshCounts();
        setConfirmedOrder({
          orderId: data.orderId!,
          orderNumber: data.orderNumber!,
          invoiceNumber: data.invoiceNumber!,
          totalAmount: data.totalAmount!,
          paymentMethod: "Cash on Delivery",
        });
        setSubmitting(false);
        return;
      }

      // Launch Razorpay Checkout
      if (!window.Razorpay) {
        showToast("Razorpay SDK failed to load. Please refresh and try again.", "error");
        setSubmitting(false);
        return;
      }

      const rzp = new window.Razorpay({
        key: data.razorpayKeyId,
        amount: data.amountPaise,
        currency: "INR",
        name: "SHARAN SILKS",
        description: `Pure Silk Order ${data.orderNumber}`,
        order_id: data.razorpayOrderId,
        prefill: {
          name: customerName,
          email: customerEmail,
          contact: customerPhone,
        },
        theme: { color: "#350B0D" },
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          const verifyRes = await fetch("/api/payments/razorpay/verify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              orderId: data.orderId,
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
            }),
          });
          const verifyJson = (await verifyRes.json()) as { error?: string };
          if (!verifyRes.ok) {
            showToast(verifyJson.error || "Payment verification failed.", "error");
            setSubmitting(false);
            return;
          }
          await refreshCounts();
          setConfirmedOrder({
            orderId: data.orderId!,
            orderNumber: data.orderNumber!,
            invoiceNumber: data.invoiceNumber!,
            totalAmount: data.totalAmount!,
            paymentMethod: "Razorpay (Verified Online Payment)",
          });
          setSubmitting(false);
        },
        modal: {
          ondismiss: () => {
            showToast("Payment cancelled. Your order remains pending.", "error");
            setSubmitting(false);
          },
        },
      });

      rzp.on("payment.failed", () => {
        showToast("Payment declined. Please try UPI, Card, or Net Banking again.", "error");
        setSubmitting(false);
      });

      rzp.open();
    } catch {
      showToast("Checkout failed. Please try again.", "error");
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F8F2E9] text-[#2B1916]">
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="lazyOnload" />

      <div className="border-b border-[#C69A50]/40 bg-[#350B0D] px-4 py-4 text-[#F8F2E9] sm:py-5">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2">
          <Link href="/" className="font-heritage text-xl font-bold tracking-wider text-[#E6C58B] sm:text-2xl">
            SHARAN SILKS
          </Link>
          <div className="flex items-center gap-2 text-xs text-[#E6C58B]">
            <Lock className="h-3.5 w-3.5" />
            <span>Encrypted Luxury Checkout</span>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-4 py-10">
        {confirmedOrder ? (
          <div className="mx-auto max-w-xl rounded-2xl border-2 border-[#C69A50] bg-white p-8 text-center luxury-shadow">
            <CheckCircle2 className="mx-auto h-14 w-14 text-emerald-700" />
            <h1 className="mt-4 font-heritage text-3xl font-bold text-[#350B0D]">
              Order Confirmed
            </h1>
            <p className="mt-2 text-sm text-[#6B5650]">
              Thank you for adorning your traditions with Sharan Silks.
            </p>

            <div className="mt-6 space-y-2 rounded-xl border border-[#C69A50]/35 bg-[#F8F2E9] p-4 text-sm text-left">
              <div className="flex justify-between">
                <span className="text-[#6B5650]">Order Number</span>
                <span className="font-bold text-[#350B0D]">{confirmedOrder.orderNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6B5650]">Invoice Number</span>
                <span className="font-semibold">{confirmedOrder.invoiceNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6B5650]">Payment Method</span>
                <span className="font-semibold">{confirmedOrder.paymentMethod}</span>
              </div>
              <div className="flex justify-between border-t border-[#C69A50]/30 pt-2 font-bold text-[#350B0D]">
                <span>Total</span>
                <span>{formatINR(confirmedOrder.totalAmount)}</span>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <a
                href={`/api/invoices/${confirmedOrder.orderId}/pdf`}
                target="_blank"
                rel="noreferrer"
                className="rounded-lg bg-[#C69A50] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-[#210607]"
              >
                Download PDF Invoice
              </a>
              <Link
                href="/account"
                className="rounded-lg bg-[#350B0D] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-[#E6C58B]"
              >
                Track Order in Account
              </Link>
            </div>
          </div>
        ) : loading ? (
          <div className="rounded-2xl bg-white p-10 text-center text-sm text-[#6B5650]">
            Preparing checkout...
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-2xl border border-[#C69A50]/40 bg-white p-10 text-center">
            <h1 className="font-heritage text-2xl font-bold text-[#350B0D]">No Items to Checkout</h1>
            <Link
              href="/collections"
              className="mt-4 inline-block rounded-lg bg-[#350B0D] px-6 py-2.5 text-xs font-bold uppercase tracking-wider text-[#E6C58B]"
            >
              Browse Sarees
            </Link>
          </div>
        ) : (
          <form onSubmit={handleCheckout} className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-7">
              {savedAddresses.length > 0 && (
                <div className="rounded-2xl border border-[#C69A50]/35 bg-white p-5">
                  <h2 className="font-heritage text-xl font-bold text-[#350B0D]">Saved Addresses</h2>
                  <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {savedAddresses.map((addr) => (
                      <button
                        key={addr.id}
                        type="button"
                        onClick={() => applySavedAddress(addr)}
                        className="rounded-xl border border-[#C69A50]/40 bg-[#F8F2E9] p-3 text-left text-xs hover:border-[#350B0D]"
                      >
                        <p className="font-bold text-[#350B0D]">{addr.label} · {addr.recipient_name}</p>
                        <p className="mt-1 text-[#6B5650]">
                          {addr.address_line1}, {addr.city}, {addr.state} – {addr.postal_code}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="rounded-2xl border border-[#C69A50]/35 bg-white p-6 space-y-4 luxury-shadow">
                <h2 className="font-heritage text-2xl font-bold text-[#350B0D]">
                  Customer & Shipping Details
                </h2>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-[#350B0D]">Full Name *</label>
                    <input
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#350B0D]">Email *</label>
                    <input
                      type="email"
                      required
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#350B0D]">
                      WhatsApp / Phone Number *
                    </label>
                    <input
                      required
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="+91 98765 43210"
                      className="mt-1 w-full rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#350B0D]">Postal PIN Code *</label>
                    <input
                      required
                      value={postalCode}
                      onChange={(e) => setPostalCode(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#350B0D]">Address Line 1 *</label>
                  <input
                    required
                    value={addressLine1}
                    onChange={(e) => setAddressLine1(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#350B0D]">
                    Address Line 2 / Landmark
                  </label>
                  <input
                    value={addressLine2}
                    onChange={(e) => setAddressLine2(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2 text-sm"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#350B0D]">City *</label>
                    <input
                      required
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#350B0D]">State *</label>
                    <input
                      required
                      value={state}
                      onChange={(e) => setState(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2 text-sm"
                    />
                  </div>
                </div>

                <label className="flex items-center gap-2 pt-2 text-xs font-medium text-[#350B0D]">
                  <input
                    type="checkbox"
                    checked={sameAsShipping}
                    onChange={(e) => setSameAsShipping(e.target.checked)}
                    className="accent-[#350B0D]"
                  />
                  Billing address is the same as shipping address
                </label>

                {!sameAsShipping && (
                  <div className="grid grid-cols-1 gap-3 border-t border-[#C69A50]/20 pt-3 sm:grid-cols-2">
                    <input
                      placeholder="Billing Address Line 1"
                      value={billingLine1}
                      onChange={(e) => setBillingLine1(e.target.value)}
                      className="sm:col-span-2 rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2 text-sm"
                    />
                    <input
                      placeholder="Billing City"
                      value={billingCity}
                      onChange={(e) => setBillingCity(e.target.value)}
                      className="rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2 text-sm"
                    />
                    <input
                      placeholder="Billing State"
                      value={billingState}
                      onChange={(e) => setBillingState(e.target.value)}
                      className="rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2 text-sm"
                    />
                    <input
                      placeholder="Billing PIN Code"
                      value={billingPostal}
                      onChange={(e) => setBillingPostal(e.target.value)}
                      className="rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2 text-sm"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-[#350B0D]">
                    Order / Gift Note (Optional)
                  </label>
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2 text-sm"
                  />
                </div>
              </div>
            </div>

            {/* Payment & Summary */}
            <div className="space-y-6 lg:col-span-5">
              <div className="rounded-2xl border border-[#C69A50]/40 bg-white p-6 space-y-5 luxury-shadow">
                <h2 className="font-heritage text-2xl font-bold text-[#350B0D]">
                  Delivery & Payment
                </h2>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#350B0D]">
                    Delivery Option
                  </label>
                  <select
                    value={deliveryOption}
                    onChange={(e) =>
                      setDeliveryOption(
                        e.target.value as "standard" | "express" | "boutique_pickup"
                      )
                    }
                    className="mt-1.5 w-full rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2 text-sm"
                  >
                    <option value="standard">Standard Insured Shipping</option>
                    <option value="express">Express Air Courier</option>
                    <option value="boutique_pickup">Boutique Pickup</option>
                  </select>
                </div>

                <div className="space-y-2.5">
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#350B0D]">
                    Payment Method
                  </label>
                  <div className="flex items-center gap-3 rounded-xl border border-[#C69A50]/60 bg-[#F8F2E9] p-3.5">
                    <CreditCard className="h-5 w-5 text-[#350B0D]" />
                    <div className="text-xs">
                      <p className="font-bold text-[#350B0D]">
                        Razorpay Online (UPI, Cards, Net Banking, Wallets)
                      </p>
                      <p className="text-[#6B5650]">Instant server-verified payment confirmation</p>
                    </div>
                  </div>
                </div>

                {pricing && (
                  <div className="space-y-2 border-t border-[#C69A50]/30 pt-4 text-sm">
                    <div className="flex justify-between">
                      <span className="text-[#6B5650]">Items ({items.length})</span>
                      <span>{formatINR(pricing.subtotal)}</span>
                    </div>
                    {pricing.discountAmount > 0 && (
                      <div className="flex justify-between text-emerald-800">
                        <span>Discount</span>
                        <span>− {formatINR(pricing.discountAmount)}</span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span className="text-[#6B5650]">Shipping</span>
                      <span>
                        {pricing.shippingAmount === 0 ? "FREE" : formatINR(pricing.shippingAmount)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#6B5650]">GST</span>
                      <span>{formatINR(pricing.taxAmount)}</span>
                    </div>
                    <div className="flex justify-between border-t border-[#C69A50]/40 pt-3 text-lg font-bold text-[#350B0D]">
                      <span>Payable Total</span>
                      <span>{formatINR(pricing.totalAmount)}</span>
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#350B0D] py-3.5 text-sm font-bold uppercase tracking-wider text-[#E6C58B] shadow-lg hover:bg-[#210607] disabled:opacity-60"
                >
                  <ShieldCheck className="h-4 w-4" />
                  {submitting ? "Processing Order..." : "Pay Securely with Razorpay"}
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
