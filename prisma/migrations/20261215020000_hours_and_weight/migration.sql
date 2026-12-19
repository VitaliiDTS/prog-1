ALTER TABLE "restaurants"
    ADD COLUMN "opens_minute" SMALLINT NOT NULL DEFAULT 0,
    ADD COLUMN "closes_minute" SMALLINT NOT NULL DEFAULT 0,
    ADD CONSTRAINT "restaurants_opens_minute_check" CHECK ("opens_minute" BETWEEN 0 AND 1439),
    ADD CONSTRAINT "restaurants_closes_minute_check" CHECK ("closes_minute" BETWEEN 0 AND 1439);

ALTER TABLE "menu_components"
    ADD COLUMN "weight_grams" INTEGER,
    ADD CONSTRAINT "menu_components_weight_grams_check" CHECK ("weight_grams" > 0),
    ADD CONSTRAINT "menu_components_combo_weight_check" CHECK ("type" = 'ITEM' OR "weight_grams" IS NULL);
