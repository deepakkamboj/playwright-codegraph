import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

import { minimatch } from 'minimatch';

import { loadRushWorkspace, type RushWorkspace } from './rush.js';
import type { RushProject } from './types.js';
import { toPosix } from './utils.js';

/** Workspace-neutral aliases; the existing Rush contracts remain supported. */
export type Workspace = RushWorkspace;
export type WorkspaceProject = RushProject;

const excludedDirectories = new Set([
  'node_modules', '.git', '.codegraph', 'dist', 'build', 'out', 'coverage',
  '.next', '.cache', 'playwright-report', 'test-results', 'test-selection-out',
]);

/** Rush takes precedence when rush.json exists, including when it is malformed. */
export function loadWorkspace(root: string): Workspace {
  return fs.existsSync(path.join(root, 'rush.json')) ? loadRushWorkspace(root) : loadNpmWorkspace(root);
}

export function loadNpmWorkspace(root: string): Workspace {
  const rootManifest = manifest(root, '.');
  const patterns = workspacePatterns(rootManifest.workspaces);
  const ignored = ignoredPaths(root);
  const blocked = (file: string) =>
    file.split('/').some((part) => excludedDirectories.has(part)) ||
    ignored.some((entry) => file === entry || file.startsWith(`${entry}/`));
  const manifests = new Map<string, Record<string, unknown>>([['.', rootManifest]]);
  const boundaries: string[] = [];
  const matched = new Set<string>();

  const visit = (folder: string) => {
    const entries = fs.readdirSync(path.join(root, folder), { withFileTypes: true })
      .sort((left, right) => left.name.localeCompare(right.name));
    for (const entry of entries) {
      const child = toPosix(path.posix.join(folder, entry.name));
      if (blocked(child)) continue;
      if (entry.isSymbolicLink()) {
        boundaries.push(child);
        if (patterns.some((pattern) => minimatch(child, pattern, { dot: true }))) {
          throw new Error(`npm workspace package must not be a symbolic link: ${child}`);
        }
        continue;
      }
      if (!entry.isDirectory()) continue;
      const ownsPackage = fs.existsSync(path.join(root, child, 'package.json'));
      const matches = patterns.filter((pattern) => minimatch(child, pattern, { dot: true }));
      const hasPackageAncestor = [...manifests.keys()].some((folder) => folder !== '.' && child.startsWith(`${folder}/`));
      if (matches.length && !ownsPackage && !hasPackageAncestor) {
        throw new Error(`npm workspace package.json is missing: ${child}`);
      }
      if (ownsPackage) {
        boundaries.push(child);
        if (matches.length) {
          const value = manifest(root, child);
          if (value.workspaces !== undefined) throw new Error(`nested npm package workspaces are unsupported: ${child}`);
          manifests.set(child, value);
          matches.forEach((pattern) => matched.add(pattern));
        }
      }
      visit(child);
    }
  };
  visit('.');
  for (const pattern of patterns) {
    if (!matched.has(pattern)) throw new Error(`npm workspace package pattern matched no packages: ${pattern}`);
  }

  const base = [...manifests].map(([folder, value]) => ({
    folder,
    name: value.name === undefined && folder === '.' ? '.' : packageName(value.name),
    manifest: value,
  }));
  if (new Set(base.map((project) => project.name)).size !== base.length) {
    throw new Error('npm workspace package names must be unique (including the root)');
  }
  const names = new Set(base.map((project) => project.name));
  const dependencies = new Map(base.map((project) => [project.name, dependenciesFor(project.manifest, names)]));
  const dependents = new Map(base.map((project) => [project.name, [] as string[]]));
  for (const [name, values] of dependencies) {
    for (const dependency of values) dependents.get(dependency)?.push(name);
  }
  const projects: WorkspaceProject[] = base.map(({ name, folder }) => ({
    name, folder, dependencies: dependencies.get(name) ?? [], dependents: (dependents.get(name) ?? []).sort(),
  })).sort((left, right) => left.folder.localeCompare(right.folder));
  const longestFirst = [...projects].sort((left, right) => right.folder.length - left.folder.length);
  return {
    projects,
    projectForFile(file) {
      const normalized = toPosix(file).replace(/^\.\//, '');
      if (!normalized || path.posix.isAbsolute(normalized) || /^[A-Za-z]:/.test(normalized) ||
          normalized.split('/').some((part) => part === '..' || part === '.') || blocked(normalized)) return undefined;
      const owner = longestFirst.find((project) =>
        project.folder === '.' || normalized === project.folder || normalized.startsWith(`${project.folder}/`));
      // An undeclared nested package or symlink must not silently become root-owned.
      const boundary = boundaries.filter((folder) => normalized === folder || normalized.startsWith(`${folder}/`))
        .sort((left, right) => right.length - left.length)[0];
      if (boundary && !manifests.has(boundary)) return undefined;
      return owner;
    },
  };
}

function manifest(root: string, folder: string): Record<string, unknown> {
  const file = path.join(root, folder, 'package.json');
  let value: unknown;
  try {
    if (fs.lstatSync(file).isSymbolicLink()) throw new Error('must not be a symbolic link');
    value = JSON.parse(fs.readFileSync(file, 'utf8')) as unknown;
  } catch (error) {
    throw new Error(`${folder}/package.json: ${error instanceof Error ? error.message : String(error)}`);
  }
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error(`${folder}/package.json must be an object`);
  return value as Record<string, unknown>;
}

function workspacePatterns(value: unknown): string[] {
  if (value === undefined) return [];
  if (value && typeof value === 'object' && !Array.isArray(value) &&
      Object.keys(value).some((key) => key !== 'packages')) {
    throw new Error('npm package workspaces object has unsupported metadata');
  }
  const packages: unknown = value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>).packages : value;
  if (!Array.isArray(packages)) throw new Error('npm package workspaces must be an array or an object with packages');
  return (packages as unknown[]).map((pattern) => {
    if (typeof pattern !== 'string' || !pattern.trim() || pattern !== pattern.trim() ||
        pattern.startsWith('!') || pattern.includes('\\') || path.posix.isAbsolute(pattern) ||
        /^[A-Za-z]:/.test(pattern) || pattern.split('/').some((part) => part === '..' || part === '.' || !part)) {
      throw new Error('npm package workspaces must contain repository-relative non-negated patterns');
    }
    return pattern;
  });
}

function packageName(value: unknown): string {
  if (typeof value !== 'string' || !/^(?:@[a-z0-9._-]+\/)?[a-z0-9._-]+$/.test(value) || value === '.' || value === '..') {
    throw new Error('npm workspace package name is invalid');
  }
  return value;
}

function dependenciesFor(value: Record<string, unknown>, names: ReadonlySet<string>): string[] {
  const dependencies = new Set<string>();
  for (const section of ['dependencies', 'devDependencies', 'optionalDependencies', 'peerDependencies']) {
    const entries = value[section];
    if (entries === undefined) continue;
    if (!entries || typeof entries !== 'object' || Array.isArray(entries)) throw new Error(`npm package ${section} must be an object`);
    for (const [name, version] of Object.entries(entries)) {
      if (typeof version !== 'string' || !version.trim()) throw new Error(`npm package dependency ${name} must have a version`);
      if (names.has(name)) dependencies.add(name);
    }
  }
  return [...dependencies].sort();
}

function ignoredPaths(root: string): string[] {
  const result = spawnSync('git', ['ls-files', '--others', '--ignored', '--exclude-standard', '--directory', '-z'], {
    cwd: root, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024, timeout: 60_000, windowsHide: true,
  });
  if (result.status !== 0) {
    if (result.stderr?.includes('not a git repository')) return [];
    throw new Error('npm workspace package discovery could not determine Git ignore boundaries');
  }
  return result.stdout.split('\0').filter(Boolean).map((entry) => toPosix(entry).replace(/\/$/, ''));
}
