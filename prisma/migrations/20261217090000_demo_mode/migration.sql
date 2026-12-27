-- Demo mode: concept products and sandbox orders are flagged so they can never mix with real trading.
ALTER TABLE "Product" ADD COLUMN "isSample" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Order" ADD COLUMN "isDemo" BOOLEAN NOT NULL DEFAULT false;
CREATE INDEX "Order_isDemo_status_createdAt_idx" ON "Order"("isDemo", "status", "createdAt");
