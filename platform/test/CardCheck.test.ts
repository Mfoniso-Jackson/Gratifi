import { beforeEach, describe, expect, it } from "vitest";
import type Stripe from "stripe";
import { createDemoClient } from "@/lib/demo/client";
import { cardDigitsFromIntent, lookUpCardDigits, paidWithCard, verifiedCustomerTipIds } from "@/lib/services/CardCheck";

function intent(last4: string, dynamic?: string) {
  return {
    id: "pi_1",
    latest_charge: { payment_method_details: { card: { last4, wallet: dynamic ? { dynamic_last4: dynamic } : null } } }
  } as unknown as Stripe.PaymentIntent;
}

describe("card check for customer data requests", () => {
  beforeEach(() => {
    delete (globalThis as { __gratifiDemoData?: unknown }).__gratifiDemoData;
  });

  it("reads the card digits, including the device number for Apple Pay and Google Pay", () => {
    expect(cardDigitsFromIntent(intent("4242"))).toEqual(["4242"]);
    expect(cardDigitsFromIntent(intent("4242", "9876"))).toEqual(["4242", "9876"]);
    expect(cardDigitsFromIntent({ latest_charge: "ch_1" } as unknown as Stripe.PaymentIntent)).toEqual([]);
  });

  it("only matches a tip paid with the card the customer named", async () => {
    const digits = await lookUpCardDigits(["pi_a", "pi_b"], async (id) => (id === "pi_a" ? intent("1111") : intent("2222")));
    expect(paidWithCard({ stripe_payment_intent_id: "pi_a" }, "1111", digits)).toBe(true);
    expect(paidWithCard({ stripe_payment_intent_id: "pi_b" }, "1111", digits)).toBe(false);
    expect(paidWithCard({ stripe_payment_intent_id: "pi_a" }, null, digits)).toBe(false);
  });

  it("treats a failed Stripe lookup as no match", async () => {
    const digits = await lookUpCardDigits(["pi_a"], async () => {
      throw new Error("Stripe is down");
    });
    expect(paidWithCard({ stripe_payment_intent_id: "pi_a" }, "1111", digits)).toBe(false);
  });

  it("filters the tips an admin selected down to the customer's own", async () => {
    const db = createDemoClient({ env: {} });
    const ids = ((await db.from("recognition_events").select("id").limit(3)).data ?? []).map((t: any) => t.id);
    expect(await verifiedCustomerTipIds(db, ids, "4242", "demo")).toEqual(expect.arrayContaining(ids));
    expect(await verifiedCustomerTipIds(db, ids, "0000", "demo")).toEqual([]);
    expect(await verifiedCustomerTipIds(db, ids, null, "demo")).toEqual([]);
    expect(await verifiedCustomerTipIds(db, ids, "4242", async () => intent("0000"))).toEqual([]);
  });
});
