-- This is an empty migration.-- Inventory can never go negative or be over-reserved, even if application code has a bug.
ALTER TABLE "ProductVariant" ADD CONSTRAINT "variant_stock_nonnegative" CHECK ("stockQuantity" >= 0);
ALTER TABLE "ProductVariant" ADD CONSTRAINT "variant_reserved_nonnegative" CHECK ("reservedQuantity" >= 0);
ALTER TABLE "ProductVariant" ADD CONSTRAINT "variant_reserved_within_stock" CHECK ("reservedQuantity" <= "stockQuantity");
ALTER TABLE "CartItem" ADD CONSTRAINT "cart_item_quantity_positive" CHECK ("quantity" > 0);
ALTER TABLE "OrderItem" ADD CONSTRAINT "order_item_quantity_positive" CHECK ("quantity" > 0);
ALTER TABLE "Review" ADD CONSTRAINT "review_rating_range" CHECK ("rating" BETWEEN 1 AND 5);
ALTER TABLE "DiscountCode" ADD CONSTRAINT "discount_uses_within_limit" CHECK ("maxUses" IS NULL OR "usedCount" <= "maxUses");
ALTER TABLE "Product" ADD CONSTRAINT "product_price_nonnegative" CHECK ("priceCents" >= 0);
