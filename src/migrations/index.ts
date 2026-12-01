import * as migration_20261201_171611_initial from './20261201_171611_initial';

export const migrations = [
  {
    up: migration_20261201_171611_initial.up,
    down: migration_20261201_171611_initial.down,
    name: '20261201_171611_initial'
  },
];
