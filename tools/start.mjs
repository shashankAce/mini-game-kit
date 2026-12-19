// Starts a kit command in the public kit: npm run <command> runs  node tools/start.mjs <command> [words].
// It runs the compiled tools made for this kind of computer (gamekit-<os>-<cpu>.aot, with the kit's own Bun) when there
// is one, else the portable copy (gamekit.js, with Node). Both are made by the kit's owner; see the README.
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

const here = import.meta.dirname;
const aot = join(here, `gamekit-${process.platform}-${process.arch}.aot`);
// The bun package names its program bun.exe on every kind of computer.
const bun = join(here, '..', 'node_modules', 'bun', 'bin', 'bun.exe');
const args = process.argv.slice(2);
const [program, ...start] = existsSync(aot) && existsSync(bun)
    ? [bun, '--aot-program-file', aot]
    : [process.execPath, join(here, 'gamekit.js')];
const { status, error } = spawnSync(program, [...start, ...args], { stdio: 'inherit' });
if (error) console.error(`The kit's tools did not start: ${error.message}. Run: npm run setup`);
process.exit(status ?? 1);
