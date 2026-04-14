#!/usr/bin/env node

import { execFileSync } from 'child_process';
import { fileURLToPath } from 'url';
import { join, dirname } from 'path';

const projectRoot = dirname(dirname(fileURLToPath(import.meta.url)));
const entrypoint = join(projectRoot, 'src', 'index.ts');

// Find tsx
const tsxPath = join(projectRoot, 'node_modules', '.bin', 'tsx');

try {
  execFileSync(process.execPath, [tsxPath, entrypoint, ...process.argv.slice(2)], {
    stdio: 'inherit',
    env: process.env,
  });
} catch (error) {
  if (error.status == null) {
    console.error(error.message);
  }
  process.exit(error.status ?? 1);
}
