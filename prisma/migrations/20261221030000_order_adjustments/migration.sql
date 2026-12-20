-- CreateTable
CREATE TABLE "order_adjustments" (
    "id" UUID NOT NULL,
    "order_id" UUID NOT NULL,
    "position" SMALLINT NOT NULL,
    "label" TEXT NOT NULL,
    "amount" DECIMAL(10,2) NOT NULL,

    CONSTRAINT "order_adjustments_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "order_adjustments_order_id_position_key" ON "order_adjustments"("order_id", "position");

-- AddForeignKey
ALTER TABLE "order_adjustments" ADD CONSTRAINT "order_adjustments_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Integrity
ALTER TABLE "order_adjustments" ADD CONSTRAINT "order_adjustments_label_check" CHECK (length(btrim("label")) > 0);
ALTER TABLE "order_adjustments" ADD CONSTRAINT "order_adjustments_amount_check" CHECK ("amount" > 0);
