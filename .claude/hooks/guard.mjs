#!/usr/bin/env node
// PreToolUse-хук My Pets Shop: детермінований захист, якому не треба "довіряти" LLM.
// Блокує (exit 2 + пояснення в stderr, яке бачить Claude):
//   1. будь-який доступ до .env-файлів (крім шаблонів .env.example, .env.production.example) — Read/Edit/Write/Grep/Glob/Bash
//   2. деструктивні команди (rm -rf, git reset --hard, docker compose down -v, DROP, payload migrate:fresh …)
//   3. force-push, --no-verify
//   4. commit / push, коли поточна гілка — master або main (робота — лише у feature-гілках)
// Написано на Node, а не bash — однаково працює на Windows і Linux.
import { execSync } from 'node:child_process';

const PROTECTED_BRANCHES = ['master', 'main'];

let raw = '';
process.stdin.on('data', (c) => (raw += c));
process.stdin.on('end', () => {
  let input;
  try { input = JSON.parse(raw); } catch { process.exit(0); }
  const tool = input.tool_name ?? '';
  const ti = input.tool_input ?? {};
  const cwd = input.cwd || process.env.CLAUDE_PROJECT_DIR || process.cwd();

  const block = (why) => {
    process.stderr.write(`[guard] Заблоковано: ${why}\n`);
    process.exit(2);
  };

  // .env, .env.local, .env.production … але НЕ шаблони .env.example і .env.production.example
  const ENV_TEMPLATES = ['.env.example', '.env.production.example'];
  const isEnvPath = (p) => {
    if (!p) return false;
    const name = String(p).replace(/\\/g, '/').split('/').pop();
    return /^\.env(\..+)?$/.test(name) && !ENV_TEMPLATES.includes(name);
  };
  const ENV_IN_CMD = /(?:^|[\s'"\/\\=<>])\.env(?:\.(?!example\b)[\w-]+)?(?![\w.-])/;

  if (['Read', 'Edit', 'Write', 'MultiEdit', 'NotebookEdit'].includes(tool)) {
    if (isEnvPath(ti.file_path)) block('файли .env під забороною (секрети). Використовуй .env.example.');
  }
  if (['Grep', 'Glob'].includes(tool)) {
    if (isEnvPath(ti.path) || (tool === 'Glob' && /(^|\/)\.env(?!\.example)/.test(ti.pattern ?? ''))) {
      block('пошук по .env під забороною.');
    }
  }

  if (tool !== 'Bash') process.exit(0);
  const cmd = String(ti.command ?? '');

  if (ENV_IN_CMD.test(cmd)) block('команда звертається до .env (секрети). Використовуй .env.example.');

  const rules = [
    [/\brm\s+-[a-zA-Z]*(rf|fr)[a-zA-Z]*\b/, 'rm -rf'],
    [/\bgit\s+reset\s+--hard\b/, 'git reset --hard (втрата незакомічених змін)'],
    [/\bgit\s+clean\s+-[a-zA-Z]*f/, 'git clean -f'],
    [/\bgit\s+push\b[^|;&]*(\s--force\b|\s-f\b|--force-with-lease)/, 'force-push'],
    [/--no-verify\b/, '--no-verify (обхід перевірок)'],
    [/\bdocker[\s-]+compose\b[^|;&]*\bdown\b[^|;&]*(\s-v\b|--volumes)/, 'docker compose down -v (знищить volume з базою)'],
    [/\bdocker\s+volume\s+(rm|prune)\b/, 'видалення docker volume'],
    [/\b(drop\s+(table|database|schema)|truncate\s+table)\b/i, 'DROP/TRUNCATE в shell'],
    [/\bpayload\s+migrate:(fresh|reset|down)\b/, 'payload migrate:fresh/reset/down (знищить дані БД)'],
  ];
  for (const [re, why] of rules) if (re.test(cmd)) block(`${why}. Якщо це справді потрібно — попроси користувача виконати вручну.`);

  if (/\bgit\s+(commit|push)\b/.test(cmd)) {
    const pushToProtected = new RegExp(`\\bgit\\s+push\\b[^|;&]*\\s(origin\\s+)?(${PROTECTED_BRANCHES.join('|')})\\b`);
    if (pushToProtected.test(cmd)) {
      block('push у master/main заборонено. Пуш тільки feature-гілки й лише за запитом користувача.');
    }
    let branch = '';
    try { branch = execSync('git branch --show-current', { cwd, encoding: 'utf8' }).trim(); } catch {}
    if (PROTECTED_BRANCHES.includes(branch)) {
      block(`ти на гілці ${branch}. Спершу створи feature-гілку: git switch -c feat/<назва> (див. .claude/rules/git-workflow.md).`);
    }
  }
  process.exit(0);
});
