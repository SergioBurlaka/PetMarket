import * as migration_20261201_173252_initial from './20261201_173252_initial';
import * as migration_20261201_190241_categories_home_fields from './20261201_190241_categories_home_fields';
import * as migration_20261201_214038_products_catalog_fields from './20261201_214038_products_catalog_fields';
import * as migration_20261202_123141_product_pack_amount_weight_step from './20261202_123141_product_pack_amount_weight_step';
import * as migration_20261202_152641_orders_checkout_fields from './20261202_152641_orders_checkout_fields';
import * as migration_20261202_171442_orders_nova_poshta_fields from './20261202_171442_orders_nova_poshta_fields';
import * as migration_20261203_105213_orders_telegram_notification from './20261203_105213_orders_telegram_notification';
import * as migration_20261203_120349_pages_and_seller from './20261203_120349_pages_and_seller';
import * as migration_20261203_184249_min_grams_default_50 from './20261203_184249_min_grams_default_50';
import * as migration_20261215_210925_staff_totp from './20261215_210925_staff_totp';
import * as migration_20261216_201610_hero_image_store_photo from './20261216_201610_hero_image_store_photo';

export const migrations = [
  {
    up: migration_20261201_173252_initial.up,
    down: migration_20261201_173252_initial.down,
    name: '20261201_173252_initial',
  },
  {
    up: migration_20261201_190241_categories_home_fields.up,
    down: migration_20261201_190241_categories_home_fields.down,
    name: '20261201_190241_categories_home_fields',
  },
  {
    up: migration_20261201_214038_products_catalog_fields.up,
    down: migration_20261201_214038_products_catalog_fields.down,
    name: '20261201_214038_products_catalog_fields',
  },
  {
    up: migration_20261202_123141_product_pack_amount_weight_step.up,
    down: migration_20261202_123141_product_pack_amount_weight_step.down,
    name: '20261202_123141_product_pack_amount_weight_step',
  },
  {
    up: migration_20261202_152641_orders_checkout_fields.up,
    down: migration_20261202_152641_orders_checkout_fields.down,
    name: '20261202_152641_orders_checkout_fields',
  },
  {
    up: migration_20261202_171442_orders_nova_poshta_fields.up,
    down: migration_20261202_171442_orders_nova_poshta_fields.down,
    name: '20261202_171442_orders_nova_poshta_fields',
  },
  {
    up: migration_20261203_105213_orders_telegram_notification.up,
    down: migration_20261203_105213_orders_telegram_notification.down,
    name: '20261203_105213_orders_telegram_notification',
  },
  {
    up: migration_20261203_120349_pages_and_seller.up,
    down: migration_20261203_120349_pages_and_seller.down,
    name: '20261203_120349_pages_and_seller',
  },
  {
    up: migration_20261203_184249_min_grams_default_50.up,
    down: migration_20261203_184249_min_grams_default_50.down,
    name: '20261203_184249_min_grams_default_50',
  },
  {
    up: migration_20261215_210925_staff_totp.up,
    down: migration_20261215_210925_staff_totp.down,
    name: '20261215_210925_staff_totp',
  },
  {
    up: migration_20261216_201610_hero_image_store_photo.up,
    down: migration_20261216_201610_hero_image_store_photo.down,
    name: '20261216_201610_hero_image_store_photo'
  },
];
