CREATE TYPE "menu_component_type" AS ENUM ('ITEM', 'COMBO');

CREATE TABLE "cuisines" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,

    CONSTRAINT "cuisines_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "restaurants" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "address" TEXT NOT NULL,
    "lat" DECIMAL(9,6) NOT NULL,
    "lng" DECIMAL(9,6) NOT NULL,
    "price_level" SMALLINT NOT NULL,
    "min_order" DECIMAL(10,2) NOT NULL,
    "delivery_radius_km" DECIMAL(5,2) NOT NULL,
    "avg_prep_minutes" INTEGER NOT NULL,
    "is_open" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "restaurants_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "restaurants_price_level_check" CHECK ("price_level" BETWEEN 1 AND 3),
    CONSTRAINT "restaurants_min_order_check" CHECK ("min_order" >= 0),
    CONSTRAINT "restaurants_delivery_radius_km_check" CHECK ("delivery_radius_km" > 0),
    CONSTRAINT "restaurants_avg_prep_minutes_check" CHECK ("avg_prep_minutes" > 0)
);

CREATE TABLE "restaurant_cuisines" (
    "restaurant_id" UUID NOT NULL,
    "cuisine_id" UUID NOT NULL,

    CONSTRAINT "restaurant_cuisines_pkey" PRIMARY KEY ("restaurant_id","cuisine_id")
);

CREATE TABLE "menu_sections" (
    "id" UUID NOT NULL,
    "restaurant_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "position" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "menu_sections_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "menu_components" (
    "id" UUID NOT NULL,
    "restaurant_id" UUID NOT NULL,
    "section_id" UUID,
    "type" "menu_component_type" NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "price" DECIMAL(10,2),
    "discount_percent" SMALLINT NOT NULL DEFAULT 0,
    "available" BOOLEAN NOT NULL DEFAULT true,
    "position" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "menu_components_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "menu_components_item_price_check" CHECK ("type" <> 'ITEM' OR "price" IS NOT NULL),
    CONSTRAINT "menu_components_price_check" CHECK ("price" IS NULL OR "price" >= 0),
    CONSTRAINT "menu_components_discount_percent_check" CHECK ("discount_percent" BETWEEN 0 AND 100)
);

CREATE TABLE "combo_components" (
    "combo_id" UUID NOT NULL,
    "component_id" UUID NOT NULL,
    "qty" INTEGER NOT NULL,

    CONSTRAINT "combo_components_pkey" PRIMARY KEY ("combo_id","component_id"),
    CONSTRAINT "combo_components_not_self_check" CHECK ("combo_id" <> "component_id"),
    CONSTRAINT "combo_components_qty_check" CHECK ("qty" > 0)
);

CREATE UNIQUE INDEX "cuisines_name_key" ON "cuisines"("name");

CREATE UNIQUE INDEX "cuisines_slug_key" ON "cuisines"("slug");

CREATE INDEX "restaurant_cuisines_cuisine_id_idx" ON "restaurant_cuisines"("cuisine_id");

CREATE INDEX "menu_sections_restaurant_id_idx" ON "menu_sections"("restaurant_id");

CREATE INDEX "menu_components_restaurant_id_idx" ON "menu_components"("restaurant_id");

CREATE INDEX "menu_components_section_id_idx" ON "menu_components"("section_id");

CREATE INDEX "combo_components_component_id_idx" ON "combo_components"("component_id");

ALTER TABLE "restaurant_cuisines" ADD CONSTRAINT "restaurant_cuisines_restaurant_id_fkey" FOREIGN KEY ("restaurant_id") REFERENCES "restaurants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "restaurant_cuisines" ADD CONSTRAINT "restaurant_cuisines_cuisine_id_fkey" FOREIGN KEY ("cuisine_id") REFERENCES "cuisines"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "menu_sections" ADD CONSTRAINT "menu_sections_restaurant_id_fkey" FOREIGN KEY ("restaurant_id") REFERENCES "restaurants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "menu_components" ADD CONSTRAINT "menu_components_restaurant_id_fkey" FOREIGN KEY ("restaurant_id") REFERENCES "restaurants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "menu_components" ADD CONSTRAINT "menu_components_section_id_fkey" FOREIGN KEY ("section_id") REFERENCES "menu_sections"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "combo_components" ADD CONSTRAINT "combo_components_combo_id_fkey" FOREIGN KEY ("combo_id") REFERENCES "menu_components"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "combo_components" ADD CONSTRAINT "combo_components_component_id_fkey" FOREIGN KEY ("component_id") REFERENCES "menu_components"("id") ON DELETE NO ACTION ON UPDATE CASCADE;
