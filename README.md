<p align="center">
  <img src="./assets/playwright-codegraph-logo.svg" width="620" alt="Playwright CodeGraph — Change to Scenario to Test">
</p>

<h1 align="center">Playwright CodeGraph</h1>

<p align="center">
  <strong>Deterministic scenario coverage and affected-test selection for TypeScript monorepos</strong>
</p>

<p align="center">
  Map every code change to customer journeys, scenario workflows, and the unit or Playwright tests that prove them.
</p>

<p align="center">
  <a href="https://github.com/deepakkamboj/playwright-codegraph/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/deepakkamboj/playwright-codegraph/actions/workflows/ci.yml/badge.svg"></a>
  <a href="https://github.com/deepakkamboj/playwright-codegraph/actions/workflows/docs.yml"><img alt="Documentation" src="https://github.com/deepakkamboj/playwright-codegraph/actions/workflows/docs.yml/badge.svg"></a>
  <a href="https://www.npmjs.com/package/playwright-codegraph"><img alt="npm version" src="https://img.shields.io/npm/v/playwright-codegraph?logo=npm&logoColor=white"></a>
  <img alt="TypeScript strict" src="https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white">
  <img alt="Playwright supported" src="https://img.shields.io/badge/Playwright-supported-2EAD33?logo=playwright&logoColor=white">
  <img alt="Node.js 20 and 22" src="https://img.shields.io/badge/Node.js-20%20%7C%2022-339933?logo=nodedotjs&logoColor=white">
  <a href="./LICENSE"><img alt="MIT license" src="https://img.shields.io/badge/License-MIT-f5c542.svg"></a>
</p>

<p align="center">
  <a href="https://deepakkamboj.github.io/playwright-codegraph/"><strong>Documentation</strong></a>
  &nbsp;&middot;&nbsp;
  <a href="./docs/codegraph-quality-report-sample.html"><strong>Interactive Report</strong></a>
  &nbsp;&middot;&nbsp;
  <a href="#getting-started"><strong>Getting Started</strong></a>
  &nbsp;&middot;&nbsp;
  <a href="./DEPLOYMENT.md"><strong>Deployment</strong></a>
</p>

---

**Playwright CodeGraph** builds an evidence-backed map from a Git diff through
source and package dependencies to customer scenarios and executable tests.
Every selection decision is explainable. When graph, history, configuration,
or coverage evidence is incomplete, the planner fails open to the full suite
instead of silently risking a missed regression.

## Why CodeGraph

### A complete, reliable map of your code

CodeGraph maps Rush and npm projects, source dependencies, scenarios, and tests to show
what changed and what it can impact. Deterministic analysis catches small
dependency changes that general-purpose text reasoning can miss.

### Tracks real code change

Source files and dependency relationships drive impact analysis directly.
Every selected test has explicit, inspectable reasons.

### Faster, easier QA

PR workflows prioritize impacted unit and Playwright tests without manual
triage. Any uncertainty safely expands to full execution rather than silently
dropping coverage.

### Full-stack testing

Unit, integration, and end-to-end tests share one plan, scenario model,
execution path, and quality report.

### Human control built in

Automation handles graph synchronization, impact analysis, orchestration, and
reporting. Developers and QA teams retain control over scenario definitions,
coverage gaps, test changes, and release decisions.

### Unified quality view

A standalone HTML dashboard combines code change, affected flows, selected
tests, scenario coverage, CI execution, shadow safety, and replay history.

## Unified HTML quality report

[![CodeGraph run brief with readiness and safety charts](./assets/codegraph-quality-report-overview.png)](./docs/codegraph-quality-report-sample.html)

The standalone dashboard combines scenario coverage, pull-request impact,
selected unit and Playwright tests, full CI execution, shadow validation, and
historical replay evidence. It also renders changed-code impact graphs and
scenario dependency workflows using inline, accessible SVG gradients. The run
brief adds scenario readiness, evidence tiles, selection flow, and replay
safety charts. Eight built-in themes include two high-contrast options.

<table>
  <tr>
    <td width="50%">
      <a href="./docs/codegraph-quality-report-sample.html#code-graph">
        <img src="./assets/codegraph-quality-report-graph.png" alt="CodeGraph impact graph connecting changed files, scenarios, and selected tests">
      </a>
      <br><strong>Change → Scenario → Test traceability</strong>
    </td>
    <td width="50%">
      <a href="./docs/codegraph-quality-report-sample.html#execution">
        <img src="./assets/codegraph-quality-report-execution.png" alt="CodeGraph execution report with outcome tiles, environment details, and commands">
      </a>
      <br><strong>Execution evidence and runner environment</strong>
    </td>
  </tr>
</table>

Open the [interactive report](./docs/codegraph-quality-report-sample.html) or
download the [standalone HTML template](./assets/codegraph-quality-report-sample.html).

## Cloud, hybrid, and on-prem

The deterministic data plane always runs inside the customer environment.
Cloud, hybrid, and on-prem profiles control only policy, history, and artifact
publication boundaries. See [DEPLOYMENT.md](./DEPLOYMENT.md), the versioned
[deployment contract](./deployment-profile.schema.json), and the runnable
[deployment examples](./examples/deployment).

## Reliability contract

`playwright-codegraph` does not claim that networks, browsers, application code,
or tests can never be nondeterministic. It makes the **selection layer**
deterministic and safe:

- Identical Git, config, workspace, scenario, test-inventory, and codegraph inputs
  produce byte-identical `plan.json` output.
- Timestamps and durations are written only to execution records.
- Missing or stale graphs, incomplete Git history, invalid configuration,
  deleted/ungraphable files, unknown repository changes, malformed tool output,
  timeouts, and selection limits expand to a full run.
- A limit never silently drops affected tests.
- Every selected test and fallback has a stable reason.

## Capabilities

### Deterministic change analysis

- Protected three-dot merge-base calculation.
- Committed, staged, unstaged, renamed, deleted, and optionally untracked
  changes.
- Cross-platform path normalization and Git-ref option-injection protection.
- Rush and npm project ownership plus dependency and reverse-dependent traversal.
- Canonical, versioned, byte-stable plans with an input fingerprint.

### Safe affected-test selection

- Required codegraph build, sync, status, version, and affected-test operations.
- Separate unit and Playwright test inventories and execution policies.
- Changed-test, graph-reachable, project-owned, direct-dependent, smoke, core,
  explicit-mapping, and scenario safety edges.
- Global triggers and project-wide expansion for inputs that a source graph
  cannot safely represent.
- Full-suite fallback for stale or missing graphs, incomplete history, invalid
  configuration, unknown files, coverage gaps, timeouts, malformed output, and
  selection or command-length limits.
- No random sampling, silent truncation, skipped affected tests, or shell-based
  command execution.

### Journey and scenario traceability

- Versioned `customer journey -> user journey -> scenario` YAML registry.
- Stable scenario IDs, actors, criticality, requirements, owners, tags, and
  declared code paths.
- Explicit `dependsOn` relationships with YAML-order defaults, unknown
  dependency validation, and cycle detection.
- `@scenario` links from unit and Playwright tests.
- Scenario-to-code-path validation using codegraph reachability.
- Scenario safety edges that select linked tests when changed code matches a
  declared scenario path.
- Duplicate IDs, unknown annotations, unresolved paths, scenarios without
  tests, and missing static links are reported as coverage gaps.

### Coverage evidence and reporting

- Static codegraph reachability, clearly labeled as declared/static evidence.
- Optional LCOV and V8 runtime evidence, clearly labeled as observed evidence.
- Canonical JSON selection, execution, scenario coverage, shadow, and replay
  artifacts.
- Human-readable Markdown scenario coverage matrix.
- Standalone HTML dashboard for scenario, PR, full CI, shadow, and replay
  workflows.
- Happy, positive, negative, edge, and corner coverage cards; eight themes;
  changed-code impact graphs; and scenario workflow diagrams.
- `explain` diagnostics for a single changed file.
- Shadow execution where the full suite remains authoritative.
- Replay aggregation for retained shadow records and missed-failure detection.

### CI and package integration

- Cache-friendly full graph build and incremental synchronization.
- GitHub Actions and Azure Pipelines examples.
- Node.js 20/22 and Windows/Linux validation.
- Typed public library API in addition to the CLI.
- Strict unknown-key configuration validation.

## Architecture

### Component architecture

```mermaid
flowchart LR
    User["Developer / CI"] --> CLI["CLI<br/>cli.ts"]
    CLI --> Config["Strict configuration<br/>config.ts"]
    CLI --> Planner["Deterministic planner<br/>planner.ts"]
    CLI --> ScenarioCommand["Scenario coverage command"]
    CLI --> Executor["Safe executor<br/>executor.ts"]
    CLI --> Shadow["Shadow + replay<br/>shadow.ts / replay.ts"]
    CLI --> HtmlReport["Standalone HTML report<br/>html-report.ts"]

    Planner --> Git["Git change detector<br/>git.ts"]
    Planner --> Rush["Rush / npm workspace model<br/>workspace.ts / rush.ts"]
    Planner --> Graph["Codegraph adapter<br/>codegraph.ts"]
    Planner --> Scenarios["Scenario registry + coverage<br/>scenarios.ts"]
    Planner --> Selector["Selection policy<br/>selection.ts"]

    Git --> GitRepo[("Git repository")]
    Rush --> RushFiles[("rush.json or npm package.json")]
    Graph --> CodegraphCLI["@colbymchenry/codegraph CLI"]
    Scenarios --> Registry[("test-scenarios.yml")]
    Scenarios --> Coverage[("LCOV / V8 evidence")]

    Git --> Selector
    Rush --> Selector
    Graph --> Selector
    Scenarios --> Selector

    Selector --> Plan[("Canonical plan.json")]
    Plan --> HtmlReport
    Plan --> Executor
    Executor --> Unit["Unit-test runner"]
    Executor --> Playwright["Playwright runner"]
    Executor --> Execution[("execution.json")]
    Execution --> HtmlReport

    ScenarioCommand --> Scenarios
    Scenarios --> ScenarioReport[("scenario-coverage.json / .md")]
    ScenarioReport --> HtmlReport
    Shadow --> Executor
    Shadow --> ShadowRecord[("shadow.json")]
    ShadowRecord --> HtmlReport
    ShadowRecord --> Replay[("replay.json")]
    Replay --> HtmlReport
    HtmlReport --> ReportFile[("codegraph-report.html")]
```

The boundaries are intentional:

| Component | Responsibility | Must not do |
|---|---|---|
| CLI | Parse commands, coordinate modules, write artifacts | Reimplement selection policy |
| Git detector | Produce normalized changed-file records | Decide which tests run |
| Workspace model | Own projects and dependency/dependent relationships | Perform file-level graph analysis |
| Codegraph adapter | Validate and invoke the required external protocol | Apply test-selection policy |
| Scenario module | Parse traceability, annotations, and coverage evidence | Conflate static links with runtime execution |
| Selector | Combine deterministic reasons and apply fail-open rules | Execute child processes |
| Executor | Run exactly the plan with `shell: false` | Add or remove selected tests |
| Shadow/replay | Measure missed failures and fallback behavior | Override the authoritative full result |

### Deterministic planning sequence

```mermaid
sequenceDiagram
    autonumber
    participant C as Developer / CI
    participant P as Planner
    participant G as Git
    participant R as Workspace model
    participant CG as Codegraph
    participant S as Scenario coverage
    participant SP as Selection policy

    C->>P: plan(baseRef, config)
    P->>G: merge-base + working-tree changes
    G-->>P: normalized ChangedFile[]
    P->>R: auto-detect Rush or npm package manifests
    R-->>P: projects + dependencies + dependents
    P->>CG: verify version and initialized index
    P->>CG: sync index
    P->>S: load registry and @scenario links
    S->>CG: validate each declared code path
    CG-->>S: statically affected tests
    S-->>P: coverage matrix + gaps
    P->>CG: affected(changed source files)
    CG-->>P: graph-reachable tests
    P->>SP: immutable normalized inputs
    alt Inputs are complete and safe
        SP-->>P: selective or empty plan
    else Any uncertainty or coverage gap
        SP-->>P: full plan + explicit fallback reasons
    end
    P-->>C: canonical plan.json
```

### Public API class and interface diagram

```mermaid
classDiagram
    class CodegraphAdapter {
        <<interface>>
        +getVersion() Promise~string~
        +status() Promise~void~
        +build(force) Promise~void~
        +sync() Promise~void~
        +affected(request) Promise~string[]~
    }

    class CliCodegraphAdapter {
        -root string
        -config CodegraphConfig
        +getVersion() Promise~string~
        +status() Promise~void~
        +build(force) Promise~void~
        +sync() Promise~void~
        +affected(request) Promise~string[]~
    }

    class RushWorkspace {
        <<interface>>
        +projects RushProject[]
        +projectForFile(file) RushProject
    }

    class SelectionPlan {
        <<interface>>
        +schemaVersion 1
        +inputFingerprint string
        +mode SelectionMode
        +changedFiles ChangedFile[]
        +changedProjects string[]
        +tests SelectedTest[]
        +fullRunReasons FullRunReason[]
    }

    class SelectedTest {
        <<interface>>
        +path string
        +kind TestKind
        +bucket TestBucket
        +project string
        +reasons SelectionReason[]
    }

    class ScenarioRegistry {
        <<interface>>
        +schemaVersion 1
        +customerJourneys CustomerJourney[]
    }

    class CustomerJourney {
        <<interface>>
        +id string
        +title string
        +userJourneys UserJourney[]
    }

    class UserJourney {
        <<interface>>
        +id string
        +title string
        +actor string
        +scenarios ScenarioDefinition[]
    }

    class ScenarioDefinition {
        <<interface>>
        +id string
        +title string
        +criticality string
        +requirementRefs string[]
        +owners string[]
        +tags string[]
        +codePaths string[]
    }

    class ScenarioCoverageReport {
        <<interface>>
        +schemaVersion 1
        +inputFingerprint string
        +entries ScenarioCoverageEntry[]
        +gaps string[]
    }

    CodegraphAdapter <|.. CliCodegraphAdapter
    RushWorkspace o-- RushProject
    SelectionPlan o-- ChangedFile
    SelectionPlan o-- SelectedTest
    SelectionPlan o-- FullRunReason
    SelectedTest o-- SelectionReason
    ScenarioRegistry o-- CustomerJourney
    CustomerJourney o-- UserJourney
    UserJourney o-- ScenarioDefinition
    ScenarioCoverageReport o-- ScenarioCoverageEntry
    ScenarioDefinition ..> SelectedTest : linked by @scenario
    ScenarioDefinition ..> CodegraphAdapter : validates code paths
```

### Traceability and evidence model

```mermaid
flowchart TD
    Customer["Customer journey"] --> UserJourney["User journey"]
    UserJourney --> Scenario["Scenario"]
    Scenario --> Requirement["Requirement references"]
    Scenario --> DeclaredPaths["Declared code-path globs"]
    Scenario --> Annotation["@scenario test links"]
    DeclaredPaths --> SourceFiles["Resolved source files"]
    SourceFiles --> Codegraph["Codegraph affected traversal"]
    Codegraph --> ReachableTests["Statically reachable tests"]
    Annotation --> LinkedTests["Scenario-linked tests"]
    ReachableTests --> StaticCheck{"Reachable and linked?"}
    LinkedTests --> StaticCheck
    StaticCheck -->|Yes| StaticEvidence["Static coverage evidence"]
    StaticCheck -->|No| Gap["Coverage gap<br/>full-run safety fallback"]
    Runtime["Optional LCOV / V8"] --> RuntimeEvidence["Observed runtime evidence"]
    StaticEvidence --> Matrix["Scenario coverage matrix"]
    RuntimeEvidence --> Matrix
```

Static and runtime evidence deliberately remain separate. Static evidence proves
that a declared code path can reach a scenario-linked test through the indexed
dependency graph. Runtime evidence proves that an instrumented execution
observed code in a file. Neither is presented as proof that every branch or
requirement assertion was validated.

## Getting Started

```bash
npm install --save-dev playwright-codegraph
```

Node.js 20 or newer is required.

For standalone scenario, PR, CI, shadow, and replay dashboards, see
[HTML reporting](./REPORTING.md).

Copy the examples:

```bash
cp node_modules/playwright-codegraph/playwright-codegraph.config.example.json playwright-codegraph.config.json
cp node_modules/playwright-codegraph/test-scenarios.example.yml test-scenarios.yml
```

### Ordinary npm repositories and npm workspaces

No `rush.json` is needed. `createPlan({ root, baseRef?, configPath?, forceFull? })`
and the CLI automatically use Rush when `rush.json` exists, otherwise npm.
Malformed Rush metadata never silently falls back to npm.

For npm workspaces, declare the actual packages in the root `package.json`:

```json
{
  "name": "application",
  "private": true,
  "workspaces": ["packages/*"],
  "dependencies": { "@example/test-infra": "*" }
}
```

`{ "workspaces": { "packages": ["packages/*"] } }` is also supported.
Without `workspaces`, the root is a single project. The root project folder is
`.` and its identity is the root package name (or `.` when no name is declared).
The deepest declared package owns nested files; undeclared nested packages
never silently become root-owned.

```ts
import { createPlan, loadWorkspace, loadNpmWorkspace } from 'playwright-codegraph';

const workspace = loadWorkspace(process.cwd()); // Rush-first auto-detection
const rootProject = workspace.projectForFile('src/main.ts');
const npmOnly = loadNpmWorkspace(process.cwd()); // explicit npm adapter
const plan = await createPlan({ root: process.cwd(), baseRef: 'origin/main' });
```

The public `Workspace` / `WorkspaceProject` types have the same shape as the
existing `RushWorkspace` / `RushProject` types; `loadRushWorkspace` is unchanged.
All project folders and ownership inputs use repository-relative paths.
Dependencies, dev, optional, and peer dependencies referencing local package
names create reverse-dependent edges. Changes to a shared package expand to
both unit and Playwright tests in dependents up to `projectDependentDepth`
(default `1`); more distant dependents use configured smoke tests.
Root-owned Playwright tests are conservatively selected for any root source
change, while scenario annotations and codegraph supply additional safety edges.

Git-ignored paths, symlinks, installed packages, and generated directories
(`dist`, `build`, `out`, `coverage`, `.next`, `.cache`, `.codegraph`,
`playwright-report`, `test-results`, `test-selection-out`) are not npm projects
and have no npm ownership. Discovery does not traverse `.git` or `node_modules`.
Duplicate identities, malformed/missing manifests, unsupported workspace
metadata, unmatched patterns, and invalid dependencies throw from the loaders;
the planner converts discovery failures to a full-suite plan.
Negated/absolute/parent-relative patterns, nested workspace declarations, and
symlinked workspace packages are deliberately unsupported.

Keep the scenario registry, initialized compatible codegraph index, and your
real test globs configured. **For npm, override `unit.fullArgs`**: the backwards-
compatible default remains `["rush", "test"]` with executable `npx`.
For example, use `unit.executable: "npx"`, `unit.args:
["vitest", "run", "{files}"]`, and `unit.fullArgs: ["vitest", "run"]` for Vitest.
Root `package.json`, `package-lock.json`, and `npm-shrinkwrap.json` are full-run
triggers by default. If overriding `globalTriggers`, retain these entries.

## Define journeys and scenarios

```yaml
schemaVersion: 1
customerJourneys:
  - id: commerce
    title: Commerce
    userJourneys:
      - id: checkout
        title: Complete checkout
        actor: shopper
        scenarios:
          - id: checkout.card-payment
            title: Pay by card
            criticality: critical
            requirementRefs: [REQ-CHECKOUT-1]
            owners: [commerce]
            tags: [smoke]
            codePaths:
              - apps/store/src/checkout/**
              - packages/payments/src/**
```

Link a whole test file or a Playwright test title/tag:

```ts
// @scenario checkout.card-payment
test('shopper pays by card @scenario:checkout.card-payment', async ({ page }) => {
  // ...
});
```

Static coverage means that codegraph maps a declared code path to a test linked
to the same scenario. Runtime coverage means an optional LCOV artifact observed
executed lines in that file. Reports label these independently.

## Commands

```bash
# Long-running graph step, suitable for a cached build-pipeline job
npx playwright-codegraph graph build
npx playwright-codegraph graph sync
npx playwright-codegraph doctor

# Deterministic selection and execution
npx playwright-codegraph plan --base origin/main
npx playwright-codegraph run

# Generate one standalone Scenario / PR / CI quality dashboard
npx playwright-codegraph report

# Measure safety: the full result is authoritative
npx playwright-codegraph shadow --base origin/main

# Aggregate retained shadow records and fail on missed failures
npx playwright-codegraph replay --records test-selection-history

# Scenario gate and optional runtime evidence
npx playwright-codegraph scenarios
npx playwright-codegraph scenarios --lcov coverage/lcov.info
npx playwright-codegraph scenarios --v8 coverage/coverage-final.json
```

Outputs default to:

- `test-selection-out/plan.json`
- `test-selection-out/execution.json`
- `test-selection-out/scenario-coverage.json`
- `test-selection-out/scenario-coverage.md`
- `test-selection-out/shadow.json`
- `test-selection-out/replay.json`
- `test-selection-out/codegraph-report.html`

The scenario command exits with code 2 when the registry has coverage gaps.

## Configuration

See
[`playwright-codegraph.config.example.json`](./playwright-codegraph.config.example.json).
Runner commands use an executable and argument array and are always spawned
with `shell: false`. `{files}` is replaced by the selected paths. If the
resulting command exceeds `maxArgumentCharacters`, that runner uses its
`fullArgs` instead.

## CI model

Graph generation is intentionally separate because a full index can be
long-running:

1. Restore `.codegraph` using a key derived from the codegraph version, lockfile,
   Rush configuration, and selector configuration.
2. Run `graph sync`; run `graph build` when no valid index exists.
3. Generate and publish the plan and scenario matrix.
4. Execute the plan. Any unsafe planner input produces a full-run plan.

See [the GitHub example](./examples/github-actions-affected.yml) and
[the Azure Pipelines example](./examples/azure-pipelines.yml).

## npm Publishing

### Prepared patch: 0.1.1

- Adds ordinary npm and npm-workspace planning without a synthetic `rush.json`.
- Preserves Rush adapter exports and the version-1 plan schema.
- Expands shared-package impact to dependent Playwright journeys as well as unit tests.
- Fails open for unsafe npm metadata and root npm manifest/lockfile changes.

After review, verify and package with `npm run check` and `npm pack --dry-run`.
The package and lockfile versions are prepared for `0.1.1`; publication remains
an explicit release action, not part of local validation.

The [`Publish npm Package`](./.github/workflows/publish.yml) workflow publishes
only after all package checks and the production dependency audit pass. Create
the `NPM_TOKEN` GitHub Actions secret in the repository or `npm` environment;
local `.env` files are ignored and are never read by the workflow.

- Publishing a GitHub release verifies that `v<release>` matches the package
  version and publishes with the `latest` tag.
- A manual workflow run supports the `latest`, `next`, and `beta` npm tags.
- npm provenance is enabled through GitHub OIDC.

## Complete Rush example

[`examples/rush-two-package`](./examples/rush-two-package) is an independently
runnable repository with two Rush projects:

```text
@demo/store-app  --->  @demo/math-core
```

It includes package manifests, TypeScript builds, Vitest unit tests, a
Playwright customer journey, an HTTP test server, Rush configuration, scenario
traceability, codegraph configuration, and commands for graph build, planning,
explanation, scenario validation, and selected execution. CI validates the
example end to end by changing math-core and asserting that the deterministic
plan selects exactly three tests across both projects.

## Current boundaries

- Rush, ordinary npm repositories, and npm workspaces are supported. pnpm/Yarn-
  specific workspace metadata and resolution protocols are not interpreted.
- `@colbymchenry/codegraph` 1.6.2 or newer in the 1.x line is required.
- Scenario code paths are file globs. Symbol-level scenario declarations are not
  part of v1.
- Runtime evidence is optional unless `scenarios.requireRuntimeEvidence` is set.
- A static link proves dependency reachability, not that an assertion validated
  every branch in the file.

## License

MIT. See [third-party notices](./THIRD_PARTY_NOTICES.md).
