# Agent rules

These rules apply to every cloud agent working in this repository.

## Scope

- Only add or update files under `apps/<kebab-slug>/` for the demo you were asked to build.
- You may update files under `tracking/` only when you were asked to.
- Do not change files at the repo root, `skills/`, or any other app's directory.
- Never create a new repository. This monorepo is the only place demos live.

## One PR per demo

Open exactly one pull request per demo. Do not split a demo across multiple PRs, and do not bundle two demos in one PR.

## Planning

Before writing app code, follow `skills/project-planning/SKILL.md` and write `apps/<slug>/PLAN.md`. Implement from that plan.

## App shape

Each app must be self-contained:

- Its own `package.json`
- Its own `bunfig.toml` containing:

```toml
[install]
minimumReleaseAge = 259200
```

Create `bunfig.toml` **before any install**. `minimumReleaseAge = 259200` (3 days) is required to avoid brand-new package versions.

- Runtime and package manager: Bun only. Use `bun install`, `bun run`, and Bun APIs. Do not add npm, pnpm, or yarn lockfiles or workflows.
- Start from an official `bunx create-*` scaffold (for example `bunx create-vite@latest`). Do not hand-roll a toolchain when a scaffold exists.
- Use shadcn/ui with the minimalist preset for UI. Prefer that preset's defaults over custom design systems.
- Prefer prebuilt libraries and official examples over bespoke implementations.
- Keep tests minimal: cover critical logic only. Skip incidental UI and scaffold tests.

## Validation (required)

The pull request **MUST** attach at least one screenshot **AND** at least one video of the running app. This is not optional. A PR without both is incomplete.

## Naming

Use a kebab-case slug for the app directory, for example `apps/omelette-chart/`.
