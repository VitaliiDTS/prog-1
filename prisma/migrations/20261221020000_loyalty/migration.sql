-- CreateTable
CREATE TABLE "loyalty_accounts" (
    "user_id" UUID NOT NULL,
    "points" INTEGER NOT NULL DEFAULT 0,
    "delivered_orders" INTEGER NOT NULL DEFAULT 0,
    "plus_until" TIMESTAMPTZ(3),
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "loyalty_accounts_pkey" PRIMARY KEY ("user_id")
);

-- CreateTable
CREATE TABLE "loyalty_entries" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "order_id" UUID,
    "points" INTEGER NOT NULL,
    "reason" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "loyalty_entries_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "loyalty_entries_user_id_created_at_idx" ON "loyalty_entries"("user_id", "created_at" DESC);

-- AddForeignKey
ALTER TABLE "loyalty_accounts" ADD CONSTRAINT "loyalty_accounts_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "loyalty_entries" ADD CONSTRAINT "loyalty_entries_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "loyalty_accounts"("user_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "loyalty_entries" ADD CONSTRAINT "loyalty_entries_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Integrity
ALTER TABLE "loyalty_accounts" ADD CONSTRAINT "loyalty_accounts_points_check" CHECK ("points" >= 0);
ALTER TABLE "loyalty_accounts" ADD CONSTRAINT "loyalty_accounts_delivered_orders_check" CHECK ("delivered_orders" >= 0);
ALTER TABLE "loyalty_entries" ADD CONSTRAINT "loyalty_entries_points_check" CHECK ("points" <> 0);
ALTER TABLE "loyalty_entries" ADD CONSTRAINT "loyalty_entries_reason_check" CHECK (length(btrim("reason")) > 0);
