import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

import { createPlan } from '../src/index.js';
import { temporaryRepository, write } from './helpers.js';

function fixture(workspaces = true) {
  const root = temporaryRepository();
  execFileSync('git', ['init', '-b', 'main'], { cwd: root });
  write(root, '.gitignore', 'node_modules/\n.codegraph-calls\n');
  write(root, 'package.json', JSON.stringify({
    name: 'application',
    ...(workspaces ? { workspaces: ['packages/*'], dependencies: { '@example/shared': '*' } } : {}),
  }));
  write(root, 'playwright-codegraph.config.json', JSON.stringify({ baseRef: 'HEAD' }));
  write(root, 'src/main.ts', 'export const main = 1;');
  write(root, 'e2e/main.spec.ts', '// @scenario main.view');
  if (workspaces) {
    write(root, 'packages/shared/package.json', '{"name":"@example/shared"}');
    write(root, 'packages/shared/src/shared.ts', 'export const shared = 1;');
    write(root, 'packages/other/package.json', JSON.stringify({
      name: '@example/other', dependencies: { '@example/shared': '*' },
    }));
    write(root, 'packages/other/e2e/other.spec.ts', '// other journey');
    write(root, 'packages/other/src/other.test.ts', '// unit');
    write(root, 'packages/isolated/package.json', '{"name":"@example/isolated"}');
    write(root, 'packages/isolated/e2e/isolated.spec.ts', '// unrelated journey');
  }
  write(root, 'test-scenarios.yml', JSON.stringify({
    schemaVersion: 1,
    customerJourneys: [{
      id: 'customer', title: 'Customer', userJourneys: [{
        id: 'main', title: 'Main', scenarios: [{
          id: 'main.view', title: 'View', criticality: 'high', requirementRefs: [], owners: [], tags: [],
          codePaths: ['src/main.ts'],
        }],
      }],
    }],
  }));
  write(root, 'node_modules/@colbymchenry/codegraph/package.json', JSON.stringify({
    name: '@colbymchenry/codegraph', version: '1.6.2', bin: { codegraph: './cli.cjs' },
  }));
  write(root, 'node_modules/@colbymchenry/codegraph/cli.cjs', `
const fs = require('node:fs');
const command = process.argv[2];
fs.appendFileSync('.codegraph-calls', command + '\\n');
if (command === '--version') console.log('1.6.2');
else if (command === 'status') console.log('{"initialized":true}');
else if (command === 'affected') {
  const files = fs.readFileSync(0, 'utf8').trim().split(/\\r?\\n/);
  if (files.includes('src/main.ts')) console.log('e2e/main.spec.ts');
}
`);
  execFileSync('git', ['add', '.'], { cwd: root });
  execFileSync('git', ['-c', 'user.name=Test', '-c', 'user.email=test@example.invalid',
    '-c', 'commit.gpgsign=false', 'commit', '-qm', 'fixture'], { cwd: root });
  return root;
}

for (const workspaces of [false, true]) {
  test(`createPlan selects root-owned journeys without Rush (workspaces=${workspaces})`, async () => {
    const root = fixture(workspaces);
    write(root, 'src/main.ts', 'export const main = 2;');
    const plan = await createPlan({ root });
    assert.equal(fs.existsSync(path.join(root, 'rush.json')), false);
    assert.equal(plan.mode, 'selective', JSON.stringify(plan.fullRunReasons));
    assert.deepEqual(plan.changedProjects, ['application']);
    assert.deepEqual(plan.tests.map((entry) => entry.path), ['e2e/main.spec.ts']);
    assert.equal(plan.tests[0]?.project, 'application');
    assert.ok(plan.tests[0]?.reasons.some((reason) => reason.code === 'covers'));
    assert.deepEqual(await createPlan({ root }), plan);
  });
}

test('shared npm workspace changes select root and dependent unit/Playwright journeys, not isolated workspaces', async () => {
  const root = fixture();
  write(root, 'packages/shared/src/shared.ts', 'export const shared = 2;');
  const plan = await createPlan({ root });
  assert.equal(plan.mode, 'selective', JSON.stringify(plan.fullRunReasons));
  assert.deepEqual(plan.changedProjects, ['@example/shared']);
  assert.deepEqual(plan.tests.map((entry) => entry.path),
    ['e2e/main.spec.ts', 'packages/other/e2e/other.spec.ts', 'packages/other/src/other.test.ts']);
  assert.ok(plan.tests.every((entry) => entry.reasons.some((reason) => reason.code === 'dependent-project')));
});

test('createPlan still uses Rush ownership and reverse dependents when rush.json exists', async () => {
  const root = fixture();
  write(root, 'rush.json', JSON.stringify({
    projects: [
      { packageName: '@example/shared', projectFolder: 'packages/shared' },
      { packageName: '@example/other', projectFolder: 'packages/other' },
    ],
  }));
  execFileSync('git', ['add', 'rush.json'], { cwd: root });
  execFileSync('git', ['-c', 'user.name=Test', '-c', 'user.email=test@example.invalid',
    '-c', 'commit.gpgsign=false', 'commit', '-qm', 'Rush metadata'], { cwd: root });
  write(root, 'packages/shared/src/shared.ts', 'export const shared = 2;');
  const plan = await createPlan({ root });
  assert.equal(plan.mode, 'selective');
  assert.deepEqual(plan.changedProjects, ['@example/shared']);
  assert.deepEqual(plan.tests.map((entry) => entry.path),
    ['packages/other/e2e/other.spec.ts', 'packages/other/src/other.test.ts']);
});

test('npm reverse dependents are transitive and cycles terminate with configured depth', async () => {
  const root = fixture();
  write(root, 'packages/shared/package.json', JSON.stringify({
    name: '@example/shared', dependencies: { '@example/other': '*' },
  }));
  write(root, 'package.json', JSON.stringify({
    name: 'application', workspaces: ['packages/*'], dependencies: { '@example/other': '*' },
  }));
  write(root, 'playwright-codegraph.config.json', JSON.stringify({ baseRef: 'HEAD', projectDependentDepth: 2 }));
  execFileSync('git', ['add', '.'], { cwd: root });
  execFileSync('git', ['-c', 'user.name=Test', '-c', 'user.email=test@example.invalid',
    '-c', 'commit.gpgsign=false', 'commit', '-qm', 'dependency cycle'], { cwd: root });
  write(root, 'packages/shared/src/shared.ts', 'export const shared = 2;');
  const plan = await createPlan({ root });
  assert.equal(plan.mode, 'selective');
  assert.ok(plan.tests.find((entry) => entry.path === 'e2e/main.spec.ts')
    ?.reasons.some((reason) => reason.code === 'dependent-project' && reason.detail.includes('distance 2')));
});

for (const file of ['package.json', 'package-lock.json', 'npm-shrinkwrap.json']) {
  test(`${file} changes trigger a full npm suite`, async () => {
    const root = fixture();
    if (file === 'package.json') {
      write(root, file, JSON.stringify({ name: 'application', workspaces: ['packages/*'] }));
    } else write(root, file, '{}');
    const plan = await createPlan({ root });
    assert.equal(plan.mode, 'full');
    assert.ok(plan.fullRunReasons.some((reason) => reason.code === 'global-trigger' && reason.detail === file));
    assert.equal(plan.tests.length, 4);
  });
}

for (const invalid of ['{', '{"name":"application","workspaces":{}}',
  '{"name":"application","workspaces":["../outside/*"]}',
  '{"name":"application","workspaces":["missing/*"]}']) {
  test(`malformed npm metadata fails open before codegraph: ${invalid}`, async () => {
    const root = fixture();
    write(root, 'package.json', invalid);
    const plan = await createPlan({ root });
    assert.equal(plan.mode, 'full');
    assert.equal(plan.fullRunReasons[0]?.code, 'invalid-config');
    assert.equal(plan.tests.length, 4);
    assert.ok(plan.tests.every((entry) => entry.reasons.some((reason) => reason.code === 'full-fallback')));
    assert.equal(fs.existsSync(path.join(root, '.codegraph-calls')), false);
  });
}

test('duplicate npm package identities fail open with a complete test inventory', async () => {
  const root = fixture();
  write(root, 'packages/other/package.json', '{"name":"application"}');
  const plan = await createPlan({ root });
  assert.equal(plan.mode, 'full');
  assert.equal(plan.fullRunReasons[0]?.code, 'invalid-config');
  assert.equal(plan.tests.length, 4);
});

test('missing Rush package metadata under a github path is not classified as Git history', async () => {
  const root = fixture();
  write(root, 'rush.json', JSON.stringify({
    projects: [{ packageName: 'missing', projectFolder: 'github/missing' }],
  }));
  const plan = await createPlan({ root });
  assert.equal(plan.mode, 'full');
  assert.equal(plan.fullRunReasons[0]?.code, 'invalid-config');
  assert.match(plan.fullRunReasons[0]?.detail ?? '', /package\.json/);
});

test('actual invalid Git history retains the Git history fallback reason', async () => {
  const root = fixture();
  const plan = await createPlan({ root, baseRef: 'refs/heads/does-not-exist' });
  assert.equal(plan.mode, 'full');
  assert.equal(plan.fullRunReasons[0]?.code, 'git-history-incomplete');
});

test('missing npm root manifest fails open to a complete test inventory', async () => {
  const root = fixture();
  fs.unlinkSync(path.join(root, 'package.json'));
  const plan = await createPlan({ root });
  assert.equal(plan.mode, 'full');
  assert.equal(plan.fullRunReasons[0]?.code, 'invalid-config');
  assert.equal(plan.tests.length, 4);
  assert.equal(fs.existsSync(path.join(root, '.codegraph-calls')), false);
});

test('undeclared nested package changes remain unknown rather than being root-owned', async () => {
  const root = fixture();
  write(root, 'vendor/unknown/package.json', '{"name":"unknown"}');
  write(root, 'vendor/unknown/src/main.ts', 'export const value = 1;');
  const plan = await createPlan({ root });
  assert.equal(plan.mode, 'full');
  assert.ok(plan.fullRunReasons.some((reason) => reason.code === 'unknown-file'));
});
