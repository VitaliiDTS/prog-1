-- AlterEnum
ALTER TYPE "payment_status" ADD VALUE 'PENDING' BEFORE 'CHARGED';
ALTER TYPE "payment_status" ADD VALUE 'FAILED' BEFORE 'REFUNDED';

-- AlterTable
ALTER TABLE "payments"
    ADD COLUMN "customer_id" UUID,
    ADD COLUMN "purpose" TEXT,
    ADD COLUMN "page_url" TEXT,
    ADD COLUMN "fail_reason" TEXT,
    ALTER COLUMN "order_id" DROP NOT NULL;

UPDATE "payments"
SET "customer_id" = "orders"."customer_id",
    "purpose" = 'Order ' || left("orders"."id"::text, 8)
FROM "orders"
WHERE "orders"."id" = "payments"."order_id";

ALTER TABLE "payments"
    ALTER COLUMN "customer_id" SET NOT NULL,
    ALTER COLUMN "purpose" SET NOT NULL;

-- CreateIndex
CREATE INDEX "payments_customer_id_created_at_idx" ON "payments"("customer_id", "created_at" DESC);

-- AddForeignKey
ALTER TABLE "payments" ADD CONSTRAINT "payments_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "payments"
    ADD CONSTRAINT "payments_purpose_check" CHECK ("purpose" <> '');
