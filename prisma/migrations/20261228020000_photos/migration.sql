ALTER TABLE "restaurants"
    ADD COLUMN "photo" TEXT,
    ADD CONSTRAINT "restaurants_photo_check" CHECK ("photo" ~ '^[a-z0-9]+(-[a-z0-9]+)*$');

ALTER TABLE "menu_components"
    ADD COLUMN "photo" TEXT,
    ADD CONSTRAINT "menu_components_photo_check" CHECK ("photo" ~ '^[a-z0-9]+(-[a-z0-9]+)*$');
