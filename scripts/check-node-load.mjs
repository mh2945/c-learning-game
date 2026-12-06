// Plain Node (no loader flags) must be able to load @clg/core from source:
// the M2 runner (also checked below) spawns worker_threads outside Vite's transform pipeline.
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const entry = pathToFileURL(resolve(here, '../packages/core/src/index.ts')).href;

let core;
try {
  core = await import(entry);
} catch (err) {
  console.error(`check-node-load: failed to import ${entry}`);
  console.error(err);
  process.exit(1);
}

const runnerEntry = pathToFileURL(resolve(here, '../packages/runner/src/node/index.ts')).href;
let runner;
try {
  runner = await import(runnerEntry);
} catch (err) {
  console.error(`check-node-load: failed to import ${runnerEntry}`);
  console.error(err);
  process.exit(1);
}

const failures = [];
if (typeof runner.createNodeRunner !== 'function') {
  failures.push(`createNodeRunner is not a function (got ${typeof runner.createNodeRunner})`);
}
for (const name of ['createRng', 'parseSave', 'applyQuizResult']) {
  if (typeof core[name] !== 'function') failures.push(`${name} is not a function (got ${typeof core[name]})`);
}
if (typeof core.contentBundleSchema !== 'object' || core.contentBundleSchema === null) {
  failures.push(`contentBundleSchema is not an object (got ${typeof core.contentBundleSchema})`);
}

if (failures.length > 0) {
  for (const f of failures) console.error(`check-node-load: ${f}`);
  process.exit(1);
}
console.log('check-node-load: @clg/core and @clg/runner load in plain Node');
