import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

import { loadNpmWorkspace, loadWorkspace } from '../src/index.js';
import { temporaryRepository as createTemporaryRepository, write } from './helpers.js';

function temporaryRepository() {
  const root = createTemporaryRepository();
  execFileSync('git', ['init', '-b', 'main'], { cwd: root });
  return root;
}

function fixture(workspaces: unknown = ['packages/*']) {
  const root = temporaryRepository();
  write(root, 'package.json', JSON.stringify({
    name: 'application', workspaces, dependencies: { '@example/shared': '*' },
  }));
  write(root, 'packages/shared/package.json', JSON.stringify({ name: '@example/shared' }));
  write(root, 'packages/other/package.json', JSON.stringify({
    name: '@example/other', peerDependencies: { '@example/shared': '*' },
  }));
  return root;
}

test('ordinary npm repositories own root source without rush.json', () => {
  const root = temporaryRepository();
  write(root, 'package.json', JSON.stringify({ name: 'application' }));
  const workspace = loadWorkspace(root);
  assert.equal(workspace.projectForFile('src/main.ts')?.name, 'application');
  assert.equal(workspace.projectForFile('.\\src\\main.ts')?.folder, '.');
  assert.deepEqual(workspace.projects, [{ name: 'application', folder: '.', dependencies: [], dependents: [] }]);
  assert.equal(fs.existsSync(path.join(root, 'rush.json')), false);
});

test('an unnamed npm root has a stable dot identity', () => {
  const root = temporaryRepository();
  write(root, 'package.json', '{"private":true}');
  assert.equal(loadWorkspace(root).projectForFile('src/main.ts')?.name, '.');
});

for (const workspaces of [['packages/*'], { packages: ['packages/*'] }]) {
  test(`npm ${JSON.stringify(workspaces)} models root, workspace edges and sorted reverse dependents`, () => {
    const workspace = loadNpmWorkspace(fixture(workspaces));
    assert.equal(workspace.projectForFile('packages/shared/src/shared.ts')?.name, '@example/shared');
    assert.equal(workspace.projectForFile('packages/shared-extra/src/main.ts')?.name, 'application');
    assert.deepEqual(workspace.projects.find((project) => project.name === '@example/shared')?.dependents,
      ['@example/other', 'application']);
    assert.deepEqual(workspace.projects.find((project) => project.name === 'application')?.dependencies, ['@example/shared']);
    assert.deepEqual(loadNpmWorkspace(fixture(workspaces)).projects, workspace.projects);
  });
}

test('overlapping globs deduplicate folders and deepest declared package owns files', () => {
  const root = fixture(['packages/*', 'packages/**']);
  write(root, 'packages/shared/nested/package.json', '{"name":"nested"}');
  write(root, 'packages/shared/src/main.ts', '');
  write(root, 'packages/shared/nested/src/main.ts', '');
  const workspace = loadWorkspace(root);
  assert.equal(workspace.projects.length, 4);
  assert.equal(workspace.projectForFile('packages/shared/nested/src/index.ts')?.name, 'nested');
});

test('all dependency sections contribute local edges; external dependencies do not', () => {
  const root = fixture();
  write(root, 'package.json', JSON.stringify({
    name: 'application', workspaces: ['packages/*'],
    devDependencies: { '@example/shared': '*' },
    optionalDependencies: { '@example/other': '*', external: '^1' },
  }));
  assert.deepEqual(loadWorkspace(root).projects.find((project) => project.name === 'application')?.dependencies,
    ['@example/other', '@example/shared']);
});

test('discovery and ownership exclude generated, installed, ignored and undeclared nested packages', () => {
  const root = fixture();
  write(root, '.gitignore', 'packages/ignored/\nignored-source/\n');
  for (const folder of ['node_modules/vendor', 'dist/generated', 'build/generated', 'coverage/generated',
    '.next/generated', '.git/generated', 'packages/ignored', 'ignored-source', 'vendor/undeclared']) {
    write(root, `${folder}/package.json`, '{"name":"application"}');
    write(root, `${folder}/src/main.ts`, '');
  }
  const workspace = loadWorkspace(root);
  assert.equal(workspace.projects.length, 3);
  for (const file of ['node_modules/vendor/src/main.ts', 'dist/generated/src/main.ts', 'build/generated/src/main.ts',
    'coverage/generated/src/main.ts', '.next/generated/src/main.ts', '.git/generated/src/main.ts',
    'packages/ignored/src/main.ts', 'ignored-source/src/main.ts', 'vendor/undeclared/src/main.ts',
    '../outside.ts', '/outside.ts', 'C:\\outside.ts', 'src/../outside.ts']) {
    assert.equal(workspace.projectForFile(file), undefined, file);
  }
});

test('workspace symlinks are rejected without traversing their targets', () => {
  const root = fixture(['links/*']);
  fs.mkdirSync(path.join(root, 'links'));
  fs.symlinkSync(path.join(root, 'packages/shared'), path.join(root, 'links/shared'), 'junction');
  assert.throws(() => loadWorkspace(root), /symbolic link/);
});

for (const workspaces of [null, 'packages/*', {}, { packages: 'packages/*' }, [42], [''], ['../outside/*'],
  ['/outside/*'], ['C:/outside/*'], ['!packages/other'], ['packages\\*'], ['./packages/*'],
  { packages: ['packages/*'], unknown: true }, ['missing/*']]) {
  test(`invalid npm workspace metadata is rejected: ${JSON.stringify(workspaces)}`, () => {
    assert.throws(() => loadWorkspace(fixture(workspaces)), /npm|package/);
  });
}

for (const value of [
  { name: 'application' }, { name: '@example/shared' }, { name: '' }, { name: 123 }, {},
  { name: '@example/other', dependencies: [] },
  { name: '@example/other', dependencies: { '@example/shared': 1 } },
  { name: '@example/other', workspaces: [] },
]) {
  test(`duplicate or malformed workspace package metadata is rejected: ${JSON.stringify(value)}`, () => {
    const root = fixture();
    write(root, 'packages/other/package.json', JSON.stringify(value));
    assert.throws(() => loadWorkspace(root), /npm|package/);
  });
}

test('missing and malformed manifests fail closed at the loader boundary', () => {
  const root = fixture();
  write(root, 'packages/other/package.json', '{');
  assert.throws(() => loadWorkspace(root));
  fs.unlinkSync(path.join(root, 'packages/other/package.json'));
  assert.throws(() => loadWorkspace(root), /package.json is missing/);
  write(root, 'package.json', '[]');
  assert.throws(() => loadWorkspace(root), /must be an object/);
});

test('Rush takes precedence and malformed Rush metadata cannot silently fall back to npm', () => {
  const root = fixture();
  write(root, 'rush.json', JSON.stringify({ projects: [{ packageName: '@example/shared', projectFolder: 'packages/shared' }] }));
  assert.deepEqual(loadWorkspace(root).projects.map((project) => project.name), ['@example/shared']);
  assert.equal(loadWorkspace(root).projectForFile('src/root.ts'), undefined);
  write(root, 'rush.json', '{}');
  assert.throws(() => loadWorkspace(root), /rush.json/);
});
