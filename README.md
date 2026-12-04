# tech-demos

Daily single-user MVP demos of new tech from my X bookmarks. One app per pick under `apps/`.

## Purpose

This is a sticky monorepo for short, single-user demos. Each approved pick becomes its own self-contained app. Cloud agents add one demo at a time and open a pull request; they never create a new repository.

## Layout

```
apps/<slug>/                 # one self-contained app per demo
  PLAN.md                    # plan written before implementation
  package.json
  bunfig.toml
skills/project-planning/     # planning skill for cloud agents
  SKILL.md
tracking/
  seen-bookmarks.json        # proposed / approved / built / skipped
AGENTS.md                    # rules for cloud agents
```

## Run an app

```bash
cd apps/<slug> && bun install && bun run dev
```

Replace `<slug>` with the app directory name (kebab-case). Each app has its own `package.json` and must be installed and started from that directory.

## Stack

- Runtime and package manager: Bun
- UI: shadcn/ui (minimalist preset), unless the demo's tech replaces that layer
