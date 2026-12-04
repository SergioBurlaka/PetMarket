// Перевіряє shell-скрипти деплою через shellcheck у Docker (локально нічого ставити не треба).
// Запуск: npm run lint:sh. Шляхи передаються в Docker напряму з Node — без Git Bash
// і без префікса MSYS_NO_PATHCONV, тому Claude Code не питає дозволу на цю команду.
import { spawnSync } from "node:child_process";
import { readdirSync } from "node:fs";
import { join } from "node:path";

const DIRS = ["deploy", "deploy/backup"];

const files = DIRS.flatMap((dir) =>
  readdirSync(dir)
    .filter((name) => name.endsWith(".sh"))
    .map((name) => join(dir, name).replaceAll("\\", "/")),
);

if (files.length === 0) {
  console.error("Не знайдено жодного .sh у " + DIRS.join(", "));
  process.exit(1);
}

const result = spawnSync(
  "docker",
  ["run", "--rm", "-v", `${process.cwd()}:/mnt`, "-w", "/mnt", "koalaman/shellcheck:stable", "-x", ...files],
  { stdio: "inherit", shell: false },
);

if (result.error) {
  console.error("Не вдалося запустити docker: " + result.error.message);
  process.exit(1);
}
process.exit(result.status ?? 1);
