import { execFile } from 'node:child_process';
import path from 'node:path';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);
const SAFE_GIT_REF_RE = /^[a-zA-Z0-9._/-]+$/;

export function resolveWithinRoot(rootDir: string, relativePath: string): string {
  const resolvedRoot = path.resolve(rootDir);
  const resolvedTarget = path.resolve(resolvedRoot, relativePath);
  const rel = path.relative(resolvedRoot, resolvedTarget);

  if (rel !== '' && (rel.startsWith('..') || path.isAbsolute(rel))) {
    throw new Error(`Path escapes allowed root directory: ${relativePath}`);
  }

  return resolvedTarget;
}

export async function readShortCommit(ref: string, cwd: string): Promise<string> {
  const trimmed = ref.trim();
  if (
    trimmed.length === 0 ||
    trimmed.length > 128 ||
    trimmed.startsWith('-') ||
    trimmed.includes('..') ||
    !SAFE_GIT_REF_RE.test(trimmed)
  ) {
    throw new Error(`Invalid git reference: ${ref}`);
  }

  const { stdout } = await execFileAsync('git', ['rev-parse', '--short', '--', trimmed], {
    cwd,
    timeout: 5_000,
  });
  return stdout.trim();
}
