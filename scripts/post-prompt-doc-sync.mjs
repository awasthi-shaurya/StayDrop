#!/usr/bin/env node
/**
 * StayDrop post-prompt documentation inventory validator and sync script.
 *
 * Designed to run either from Codex/Cursor project `stop` hook (`--from-hook`)
 * or directly as a local CLI wrapper (`node scripts/post-prompt-doc-sync.mjs`).
 *
 * Guardrails:
 * - Zero Git or GitHub invocations (no commits, pushes, branches, or PRs).
 * - Fail-closed when required documentation files are missing, undocumented `.md`
 *   files exist on disk, writable `.md` files are empty, or docs are stale.
 * - Prevents recursive execution when triggered inside an active doc-sync pass.
 */

import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const INVENTORY_PATH = "docs/markdown-file-inventory.md";
const LOCK_PATH = path.join(os.tmpdir(), "staydrop-post-prompt-doc-sync.lock");
const LOCKED_REPO_FILE_COUNT = 649;
const LOCKED_MARKDOWN_COUNT = 69;
const IGNORED_GENERATED_FILES = new Set(["apps/web/next-env.d.ts"]);

const REQUIRED_PATHS = [
  "README.md",
  "AGENTS.md",
  "docs/README.md",
  "docs/acceptance-criteria.md",
  "docs/accessibility-guidelines.md",
  "docs/animation-system.md",
  "docs/api-contracts.md",
  "docs/design-system.md",
  "docs/doc-sync-automation.md",
  "docs/markdown-file-inventory.md",
  "docs/route-and-page-inventory.md",
  "docs/state-machines.md",
  "docs/product/journeys.md",
  "docs/development/testing-guide.md",
  "docs/development/release-process.md",
  "docs/operations/retention-and-deletion.md",
  "supabase/policies/rls-policy-matrix.md",
  "scripts/post-prompt-doc-sync.mjs",
  ".cursor/hooks.json",
];

const FROZEN_MD_PREFIXES = [
  ".github/",
  "docs/architecture/",
  "docs/requirements/",
  "ops/",
];

const CODE_TO_DOC_RULES = [
  { prefix: "apps/web/src/app/", doc: "docs/route-and-page-inventory.md" },
  { prefix: "packages/api-client/", doc: "docs/api-contracts.md" },
  { prefix: "packages/contracts/", doc: "docs/api-contracts.md" },
  { prefix: "packages/ui/src/tokens.css", doc: "docs/design-system.md" },
  { prefix: "packages/ui/src/typography.ts", doc: "docs/animation-system.md" },
  { prefix: "packages/ui/", doc: "docs/design-system.md" },
  { prefix: "apps/web/src/features/notifications/", doc: "docs/operations/retention-and-deletion.md" },
  { prefix: "apps/web/src/features/privacy/", doc: "docs/operations/retention-and-deletion.md" },
  { prefix: "tests/unit/", doc: "docs/development/testing-guide.md" },
  { prefix: "supabase/", doc: "supabase/policies/rls-policy-matrix.md" },
];

function isFrozenMarkdownPath(relPath) {
  return FROZEN_MD_PREFIXES.some((prefix) => relPath.startsWith(prefix));
}

function walkRepositoryFiles(dir, rootDir, acc = { all: [], md: [] }) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (
      entry.name === "node_modules" ||
      entry.name === ".next" ||
      entry.name === ".turbo" ||
      entry.name === ".git"
    ) {
      continue;
    }
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkRepositoryFiles(full, rootDir, acc);
    } else if (entry.isFile()) {
      const rel = path.relative(rootDir, full).split(path.sep).join("/");
      if (!IGNORED_GENERATED_FILES.has(rel)) {
        acc.all.push(rel);
      }
      if (entry.name.endsWith(".md")) {
        acc.md.push(rel);
      }
    }
  }
  acc.all.sort((a, b) => a.localeCompare(b));
  acc.md.sort((a, b) => a.localeCompare(b));
  return acc;
}

function parseArgs(argv) {
  const parsed = {
    fromHook: false,
    dryRun: false,
    refreshInventory: false,
    promptTitle: "",
    files: [],
    updatedDocs: [],
    verifySummary: "",
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--from-hook") parsed.fromHook = true;
    else if (arg === "--dry-run") parsed.dryRun = true;
    else if (arg === "--refresh-inventory") parsed.refreshInventory = true;
    else if (arg === "--prompt" && i + 1 < argv.length) {
      parsed.promptTitle = argv[++i];
    } else if (arg === "--files" && i + 1 < argv.length) {
      parsed.files = argv[++i]
        .split(",")
        .map((s) => s.trim().replaceAll("\\", "/"))
        .filter(Boolean);
    } else if (arg === "--updated-docs" && i + 1 < argv.length) {
      parsed.updatedDocs = argv[++i]
        .split(",")
        .map((s) => s.trim().replaceAll("\\", "/"))
        .filter(Boolean);
    } else if (arg === "--verify" && i + 1 < argv.length) {
      parsed.verifySummary = argv[++i];
    }
  }

  return parsed;
}

function readHookStdin() {
  if (process.stdin.isTTY) {
    return null;
  }
  try {
    const raw = fs.readFileSync(0, "utf8").trim();
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function parseInventoryTable(inventoryContent) {
  const startMarker = "<!-- INVENTORY_START -->";
  const endMarker = "<!-- INVENTORY_END -->";
  const startIdx = inventoryContent.indexOf(startMarker);
  const endIdx = inventoryContent.indexOf(endMarker);
  if (startIdx === -1 || endIdx === -1 || endIdx <= startIdx) {
    throw new Error(
      `Missing INVENTORY_START/INVENTORY_END markers in ${INVENTORY_PATH}.`,
    );
  }

  const block = inventoryContent.slice(startIdx + startMarker.length, endIdx);
  const rows = [];
  for (const line of block.split(/\r?\n/)) {
    const match = line.match(/^\|\s*`([^`]+)`\s*\|\s*([^|]+)\|\s*([^|]+)\|\s*([^|]+)\|$/);
    if (match) {
      rows.push({
        path: match[1].trim(),
        subject: match[2].trim(),
        lockPolicy: match[3].trim(),
        lastReviewed: match[4].trim(),
      });
    }
  }
  return { rows, startIdx: startIdx + startMarker.length, endIdx };
}

function validateRepositoryDocs(diskRepoFiles, diskMarkdownFiles, inventoryRows, cli) {
  const errors = [];

  if (diskRepoFiles.length !== LOCKED_REPO_FILE_COUNT) {
    errors.push(
      `Locked file structure violation: expected ${LOCKED_REPO_FILE_COUNT} repository files, found ${diskRepoFiles.length}.`,
    );
  }
  if (diskMarkdownFiles.length !== LOCKED_MARKDOWN_COUNT) {
    errors.push(
      `Locked Markdown count violation: expected ${LOCKED_MARKDOWN_COUNT} .md files, found ${diskMarkdownFiles.length}.`,
    );
  }

  for (const req of REQUIRED_PATHS) {
    if (!fs.existsSync(path.join(ROOT, req))) {
      errors.push(`Missing required path: ${req}`);
    }
  }

  const inventoryMap = new Map(inventoryRows.map((r) => [r.path, r]));

  for (const rel of diskMarkdownFiles) {
    if (!inventoryMap.has(rel) && !cli.refreshInventory) {
      errors.push(`Undocumented Markdown file on disk: ${rel}`);
    }
    if (!isFrozenMarkdownPath(rel)) {
      const size = fs.statSync(path.join(ROOT, rel)).size;
      if (size === 0) {
        errors.push(`Writable Markdown file is empty (0 bytes): ${rel}`);
      }
    }
  }

  for (const row of inventoryRows) {
    if (!fs.existsSync(path.join(ROOT, row.path))) {
      errors.push(`Inventory lists missing file: ${row.path}`);
    }
  }

  const nonDocChanged = cli.files.filter(
    (f) => !f.endsWith(".md") && f !== ".cursor/hooks.json",
  );
  if (nonDocChanged.length > 0) {
    const expectedDocs = new Set();
    for (const changed of nonDocChanged) {
      for (const rule of CODE_TO_DOC_RULES) {
        if (changed.startsWith(rule.prefix)) {
          expectedDocs.add(rule.doc);
        }
      }
    }
    const explicitlyHandled = new Set([...cli.files, ...cli.updatedDocs]);
    for (const expectedDoc of expectedDocs) {
      if (!explicitlyHandled.has(expectedDoc)) {
        errors.push(
          `Potential stale doc: code change matches ${expectedDoc}, but neither updated nor marked reviewed in --updated-docs.`,
        );
      }
    }
  }

  return errors;
}

function appendSyncRecord(content, entryMarkdown, todayIso, diskFiles, inventoryRows, refresh) {
  let updated = content;

  if (refresh) {
    const { rows, startIdx, endIdx } = parseInventoryTable(updated);
    const existingByPath = new Map(rows.map((r) => [r.path, r]));
    const header = [
      "",
      "| Exact Repository-Relative Path | Canonical Mapping / Subject | Lock Policy | Last Reviewed |",
      "|---|---|---|---|",
    ];
    for (const rel of diskFiles) {
      const prev = existingByPath.get(rel);
      const subject = prev ? prev.subject : "Added Markdown doc";
      const lockPolicy = prev
        ? prev.lockPolicy
        : isFrozenMarkdownPath(rel)
          ? "Frozen"
          : "Writable";
      header.push(`| \`${rel}\` | ${subject} | ${lockPolicy} | ${todayIso} |`);
    }
    header.push("");
    updated =
      updated.slice(0, startIdx) + header.join("\n") + updated.slice(endIdx);
  }

  const syncEndMarker = "<!-- SYNC_RECORD_END -->";
  const syncEndIdx = updated.indexOf(syncEndMarker);
  if (syncEndIdx === -1) {
    throw new Error(`Missing SYNC_RECORD_END marker in ${INVENTORY_PATH}.`);
  }

  updated =
    updated.slice(0, syncEndIdx).trimEnd() +
    `\n\n${entryMarkdown}\n` +
    updated.slice(syncEndIdx);

  return updated;
}

function main() {
  const cli = parseArgs(process.argv.slice(2));

  // Recursive invocation guard (env + stdin + external tmp lock).
  if (process.env.STAYDROP_DOC_SYNC_ACTIVE === "1") {
    if (cli.fromHook) process.stdout.write("{}\n");
    process.exit(0);
  }

  let hookPayload = null;
  if (cli.fromHook) {
    hookPayload = readHookStdin();
    if (
      hookPayload?.stop_hook_active === true ||
      Number(hookPayload?.loop_count ?? 0) >= 1 ||
      fs.existsSync(LOCK_PATH)
    ) {
      process.stdout.write("{}\n");
      process.exit(0);
    }
  }

  process.env.STAYDROP_DOC_SYNC_ACTIVE = "1";
  let createdLock = false;
  try {
    fs.writeFileSync(LOCK_PATH, `${process.pid}\n`, "utf8");
    createdLock = true;
  } catch {
    // Non-fatal if tmp lock cannot be written; env guard remains active.
  }

  try {
    const absInventory = path.join(ROOT, INVENTORY_PATH);
    if (!fs.existsSync(absInventory)) {
      const msg = `Missing authoritative inventory file: ${INVENTORY_PATH}`;
      if (cli.fromHook) {
        process.stdout.write(JSON.stringify({ followup_message: msg }) + "\n");
        process.exit(2);
      }
      console.error(msg);
      process.exit(1);
    }

    const inventoryRaw = fs.readFileSync(absInventory, "utf8");
    const { rows: inventoryRows } = parseInventoryTable(inventoryRaw);
    const { all: diskRepoFiles, md: diskMarkdownFiles } = walkRepositoryFiles(ROOT, ROOT);

    const errors = validateRepositoryDocs(
      diskRepoFiles,
      diskMarkdownFiles,
      inventoryRows,
      cli,
    );
    if (errors.length > 0) {
      const detail = errors.join(" | ");
      if (cli.fromHook) {
        process.stdout.write(
          JSON.stringify({
            followup_message: `Documentation sync check failed: ${detail}`,
          }) + "\n",
        );
        process.exit(2);
      }
      console.error(`DOC_SYNC_FAILED: ${detail}`);
      process.exit(1);
    }

    if (!cli.dryRun && (cli.promptTitle || cli.refreshInventory)) {
      const nowIso = new Date().toISOString();
      const todayDate = nowIso.slice(0, 10);
      const updatedSet = new Set([
        INVENTORY_PATH,
        ...cli.updatedDocs.filter((p) => p.endsWith(".md")),
        ...cli.files.filter((p) => p.endsWith(".md")),
      ]);
      const updatedList = Array.from(updatedSet).sort((a, b) => a.localeCompare(b));
      const unchangedWritable = diskMarkdownFiles.filter(
        (p) => !updatedSet.has(p) && !isFrozenMarkdownPath(p),
      );
      const unchangedFrozenCount = diskMarkdownFiles.filter(
        (p) => !updatedSet.has(p) && isFrozenMarkdownPath(p),
      ).length;

      const promptLabel = cli.promptTitle || "Manual Doc-Sync Check";
      const changedFilesText =
        cli.files.length > 0 ? cli.files.map((f) => `\`${f}\``).join(", ") : "none specified";
      const verifyText = cli.verifySummary || "not provided";

      const entry = [
        `### ${nowIso} — ${promptLabel}`,
        "",
        `- **Changed Files Passed**: ${changedFilesText}`,
        `- **Updated Docs (${updatedList.length})**: ${updatedList.map((d) => `\`${d}\``).join(", ")}`,
        `- **Reviewed — No Update Required (Writable: ${unchangedWritable.length})**: ${
          unchangedWritable.length > 0
            ? unchangedWritable.map((d) => `\`${d}\``).join(", ")
            : "none"
        }`,
        `- **Reviewed — No Update Required (Frozen in AGENTS.md: ${unchangedFrozenCount})**: \`docs/requirements/**\`, \`docs/architecture/**\`, \`ops/**\`, \`.github/pull_request_template.md\``,
        `- **Verification**: ${verifyText}`,
      ].join("\n");

      const nextInventory = appendSyncRecord(
        inventoryRaw,
        entry,
        todayDate,
        diskMarkdownFiles,
        inventoryRows,
        cli.refreshInventory,
      );
      fs.writeFileSync(absInventory, nextInventory, "utf8");
    }

    if (cli.fromHook) {
      process.stdout.write("{}\n");
    } else {
      console.log(
        `DOC_SYNC_OK: repo_files=${diskRepoFiles.length} md_files=${diskMarkdownFiles.length} dry_run=${cli.dryRun}`,
      );
    }
    process.exit(0);
  } finally {
    if (createdLock) {
      try {
        fs.unlinkSync(LOCK_PATH);
      } catch {
        // Ignore cleanup errors.
      }
    }
  }
}

main();
