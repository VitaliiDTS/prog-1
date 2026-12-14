ALTER TABLE "combo_components" DROP CONSTRAINT "combo_components_component_id_fkey";

ALTER TABLE "combo_components" ADD CONSTRAINT "combo_components_component_id_fkey" FOREIGN KEY ("component_id") REFERENCES "menu_components"("id") ON DELETE NO ACTION ON UPDATE CASCADE DEFERRABLE INITIALLY DEFERRED;

ALTER TABLE "restaurants"
    ADD CONSTRAINT "restaurants_lat_check" CHECK ("lat" BETWEEN -90 AND 90),
    ADD CONSTRAINT "restaurants_lng_check" CHECK ("lng" BETWEEN -180 AND 180);

ALTER TABLE "menu_components"
    ADD CONSTRAINT "menu_components_combo_price_check" CHECK ("type" = 'ITEM' OR "price" IS NULL),
    ADD CONSTRAINT "menu_components_item_discount_check" CHECK ("type" = 'COMBO' OR "discount_percent" = 0);
