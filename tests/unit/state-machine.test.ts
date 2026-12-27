import { describe, expect, it } from "vitest";
import { allowedNextStatuses, checkTransition, commitsStock, releasesReservation, type TransitionContext } from "@/server/orders/state-machine";

const cod: TransitionContext = { actor: "admin", paymentMethod: "CASH_ON_DELIVERY", paymentStatus: "UNPAID" };
const online: TransitionContext = { actor: "admin", paymentMethod: "CHAPA", paymentStatus: "UNPAID" };

describe("order state machine", () => {
  it("lets an admin confirm a cash-on-delivery order but not an unpaid online one", () => {
    expect(checkTransition("PENDING_PAYMENT", "CONFIRMED", cod).ok).toBe(true);
    expect(checkTransition("PENDING_PAYMENT", "CONFIRMED", online).ok).toBe(false);
  });
  it("only the system can mark an order paid", () => {
    expect(checkTransition("PAYMENT_PENDING", "PAID", { ...online, actor: "admin" }).ok).toBe(false);
    expect(checkTransition("PAYMENT_PENDING", "PAID", { ...online, actor: "customer" }).ok).toBe(false);
    expect(checkTransition("PAYMENT_PENDING", "PAID", { ...online, actor: "system" }).ok).toBe(true);
  });
  it("blocks illegal jumps", () => {
    expect(checkTransition("PENDING_PAYMENT", "SHIPPED", cod).ok).toBe(false);
    expect(checkTransition("DELIVERED", "CANCELLED", cod).ok).toBe(false);
    expect(checkTransition("REFUNDED", "DELIVERED", cod).ok).toBe(false);
  });
  it("requires cash to be collected before a COD order is delivered", () => {
    expect(checkTransition("SHIPPED", "DELIVERED", cod).ok).toBe(false);
    expect(checkTransition("SHIPPED", "DELIVERED", { ...cod, cashCollected: true }).ok).toBe(true);
  });
  it("requires a verified payment before an online order is delivered or refunded", () => {
    expect(checkTransition("SHIPPED", "DELIVERED", online).ok).toBe(false);
    expect(checkTransition("SHIPPED", "DELIVERED", { ...online, paymentStatus: "PAID" }).ok).toBe(true);
    expect(checkTransition("CANCELLED", "REFUNDED", online).ok).toBe(false);
    expect(checkTransition("CANCELLED", "REFUNDED", { ...online, paymentStatus: "PAID" }).ok).toBe(true);
  });
  it("customers can cancel an unpaid confirmed order but not a paid one", () => {
    expect(checkTransition("CONFIRMED", "CANCELLED", { ...cod, actor: "customer" }).ok).toBe(true);
    expect(checkTransition("CONFIRMED", "CANCELLED", { ...online, actor: "customer", paymentStatus: "PAID" }).ok).toBe(false);
    expect(checkTransition("PROCESSING", "CANCELLED", { ...cod, actor: "customer" }).ok).toBe(false);
  });
  it("lists next steps for the admin", () => {
    expect(allowedNextStatuses("CONFIRMED", cod)).toEqual(["PROCESSING", "CANCELLED"]);
  });
  it("releases reservations on cancel before dispatch and commits stock on dispatch", () => {
    expect(releasesReservation("PROCESSING", "CANCELLED")).toBe(true);
    expect(releasesReservation("SHIPPED", "RETURNED")).toBe(false);
    expect(commitsStock("SHIPPED")).toBe(true);
    expect(commitsStock("DELIVERED")).toBe(false);
  });
});
