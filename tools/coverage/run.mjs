import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';

const tool = path.dirname(fileURLToPath(import.meta.url));
const cwd = path.resolve(tool, '../..');
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'powderline-coverage-'));
const raw = path.join(temp, 'raw');
const report = path.resolve(process.argv[2] ?? path.join(temp, 'coverage.json'));
fs.mkdirSync(raw);
const env = {...process.env, KATA_COVERAGE_CONFIG:path.join(tool, 'scope.json')};
delete env.KATA_COVERAGE_RUN;

function run(args, extra = {}) {
  const result = spawnSync(process.execPath, args, {
    cwd, env:{...env, ...extra}, stdio:'inherit'
  });
  if (result.error) throw result.error;
  if (result.status !== 0) throw Error('Coverage command failed: ' + (result.status ?? result.signal));
}

try {
  const tests = fs.readdirSync(path.join(tool, 'tests'))
    .filter(name => name.endsWith('.case.cjs')).sort()
    .map(name => path.join(tool, 'tests', name));
  run(['--require',path.join(tool, 'vm-coverage.cjs'),'--test',...tests],
    {KATA_COVERAGE_RUN:raw});
  run([path.join(tool,'report.mjs'),raw,report]);
  console.log('Coverage data:', report);
} finally {
  // This directory is unique to this invocation; preserve a default report in it.
  fs.rmSync(raw,{recursive:true,force:true});
}
