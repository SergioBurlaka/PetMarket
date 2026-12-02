import * as migration_20261201_173252_initial from './20261201_173252_initial';
import * as migration_20261201_190241_categories_home_fields from './20261201_190241_categories_home_fields';
import * as migration_20261201_214038_products_catalog_fields from './20261201_214038_products_catalog_fields';
import * as migration_20261202_123141_product_pack_amount_weight_step from './20261202_123141_product_pack_amount_weight_step';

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
    name: '20261202_123141_product_pack_amount_weight_step'
  },
];
