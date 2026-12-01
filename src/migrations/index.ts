import * as migration_20261201_173252_initial from './20261201_173252_initial';
import * as migration_20261201_190241_categories_home_fields from './20261201_190241_categories_home_fields';

export const migrations = [
  {
    up: migration_20261201_173252_initial.up,
    down: migration_20261201_173252_initial.down,
    name: '20261201_173252_initial',
  },
  {
    up: migration_20261201_190241_categories_home_fields.up,
    down: migration_20261201_190241_categories_home_fields.down,
    name: '20261201_190241_categories_home_fields'
  },
];
