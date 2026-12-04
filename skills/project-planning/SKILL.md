---
name: project-planning
description: Plan a single-user MVP demo in this monorepo before writing app code. Use when starting a new apps/<slug>/ demo, after a pick is approved, or when asked to write PLAN.md. Outputs goal, MVP and outs, tasks, stack with rationale, and deferred items.
---

# Project planning

Use this skill before implementing any new demo in `apps/<slug>/`. Write the plan to `apps/<slug>/PLAN.md`, then implement from that file. Do not start scaffolding or installing packages until the plan is written.

## When to use

- A demo pick has been approved and you need to plan the app
- You are about to add a new directory under `apps/`
- You were asked to produce or revise `PLAN.md`

## Workflow

1. Read `AGENTS.md` and this skill. Confirm the slug (kebab-case) and that you will only touch `apps/<slug>/` (and `tracking/` if asked).
2. Gather just enough context. Prefer official docs and the approved pick's source (bookmark, README, or example) over speculation.
3. Use subagents when it helps you go faster without bloating the plan:
   - Explore official `bunx create-*` scaffolds and the target library's quickstart in parallel.
   - Check how shadcn/ui's minimalist preset is initialized on the chosen scaffold.
   - Do not spawn implementation subagents during planning. Planning is design, not coding.
4. Decide the smallest useful demo (MVP-first). Cut anything that is not needed to show the new tech working for a single user.
5. Write `apps/<slug>/PLAN.md` using the output shape below.
6. Stop. Implementation starts only after the plan exists in the working tree you will commit.

## Planning rules

- **MVP-first.** Ship one thin, working path that demonstrates the bookmarked tech. Defer polish, extra pages, auth, multi-user features, and nice-to-haves.
- **Bun only.** Runtime and package manager are Bun. Scripts, installs, and tooling must work with Bun.
- **Scaffold, don't invent.** Start from an official `bunx create-*` template. Choose the official scaffold that best fits the demo (for example Vite + React). Record the exact create command in the plan.
- **bunfig before install.** Every app needs a `bunfig.toml` at `apps/<slug>/bunfig.toml` with:

  ```toml
  [install]
  minimumReleaseAge = 259200
  ```

  Create this file before running `bun install` or any other install. Do not weaken or remove `minimumReleaseAge`.
- **shadcn/ui, minimalist preset.** Use shadcn/ui with the minimalist preset for UI unless the demo's tech is itself a UI kit that replaces it. Prefer default components and layout over custom styling.
- **Prebuilt over bespoke.** Use the library's official APIs, examples, and existing components. Do not write a custom equivalent of something the stack already provides.
- **Self-contained app.** The demo lives entirely under `apps/<slug>/` with its own `package.json`. Do not add a repo-root app workspace or shared package unless the plan explicitly needs a tiny local helper inside that app directory.
- **Minimal tests.** Plan tests only for critical logic. Do not budget for broad UI coverage.
- **One PR.** The work is a single pull request. The PR must include at least one screenshot and at least one video of the running app.
- **Never create a new repository.**

## Subagent use

- Use subagents for bounded research: scaffold options, library quickstarts, and known pitfalls.
- Give each subagent a single question and ask for a short answer (command, constraint, or recommendation plus rationale).
- You own the plan. Do not paste subagent transcripts into `PLAN.md`. Synthesize.
- Do not delegate writing `PLAN.md` or implementing the app to a subagent during this skill.

## Output shape

Write `apps/<slug>/PLAN.md` with these sections, in this order:

### Goal

One short paragraph: who the demo is for (single user), which technology is being demonstrated, and what "it works" looks like.

### MVP + outs

- **MVP:** A bullet list of the minimum features and screens needed to show the tech working.
- **Outs:** A bullet list of what is explicitly out of scope for this demo (auth, persistence, extra views, and so on).

### Task list

An ordered checklist of implementation steps, starting with scaffolding and `bunfig.toml`, then shadcn setup, then feature work, then the required screenshot and video. Keep tasks small enough to complete in one sitting.

### Stack with rationale

Name each chosen piece and why:

- `bunx create-*` scaffold and command
- UI (shadcn/ui minimalist preset, or a justified exception)
- The bookmarked library or tool, and any other dependencies
- Test approach (critical logic only, or none if there is no critical logic)

### Deferred items

A list of follow-ups that are intentionally not in this PR. These must not be required for the MVP to run.
