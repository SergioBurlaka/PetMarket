// Перевіряє GitHub Actions workflows (.github/workflows/*.yml) через actionlint у Docker.
// Запуск: npm run lint:gha. Шляхи передаються в Docker напряму з Node — без Git Bash
// і без префікса MSYS_NO_PATHCONV, тому Claude Code не питає дозволу на цю команду.
import { spawnSync } from "node:child_process";

const result = spawnSync(
  "docker",
  ["run", "--rm", "-v", `${process.cwd()}:/repo`, "-w", "/repo", "rhysd/actionlint:latest", "-no-color"],
  { stdio: "inherit", shell: false },
);

if (result.error) {
  console.error("Не вдалося запустити docker: " + result.error.message);
  process.exit(1);
}
process.exit(result.status ?? 1);
