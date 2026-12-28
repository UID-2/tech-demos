# Tahoe UI Co-pilot Desk

A one-page desk for [Tahoe UI](https://github.com/bravohenry/tahoeui) 0.1.4: a project-settings form and a small weekly-signups chart on the left, and a Tahoe chat panel on the right. A person and a co-pilot operate the same controls. The co-pilot reads the page with `agent.snapshot()` and changes it with `agent.act()` from UI SDK's agent bridge. Saving waits for a Tahoe Dialog.

By default the co-pilot is scripted and uses mock data. No API key is required.

## Run

```bash
cd apps/tahoe-agent-desk
bun install
bun run dev
```

```bash
bun test
bun run build
bun run preview
```

## Install Tahoe UI

`tahoeui` is a CLI. It copies editable source into `src/components/tahoeui/` and installs the packages that source imports.

```bash
bun add -d tahoeui@0.1.4
bunx tahoeui init
bunx tahoeui add tabs select input field switch slider button dialog toast message composer
```

Do not run `bunx tahoeui@0.1.4` (the script is not found that way). Do not run `tahoeui update` after install.

`@ui-sdk/core` and `@ui-sdk/react` stay at the exact `0.1.0-beta.26` the CLI installs.

## bunfig.toml

```toml
[install]
minimumReleaseAge = 259200
minimumReleaseAgeExcludes = ["tahoeui", "@invar-ui/icons"]
```

`tahoeui@0.1.4` and every `@invar-ui/icons` version that satisfies `^0.1.4` are newer than 72 hours, so those two names are excluded. `minimumReleaseAge` stays at 259200.

## Components used

Tabs, Select, Input, Field, Switch, Slider, Button, Dialog, Toast, Conversation, Message, Composer, ToolCall (pulled in by Message).

## TypeScript

`src/components/tahoeui/ui/tool-call.tsx` has an intentional `case "input-available"` fallthrough. `tsconfig.app.json` sets `"noFallthroughCasesInSwitch": false` so `tsc -b` accepts that file. The Tahoe sources are unmodified CLI output.

## Optional live model

If `OPENROUTER_API_KEY` or `OPENAI_API_KEY` is set in the environment, a local `/api/chat` endpoint exposes `agentTools` (`snapshot`, `act`, `query`) to the model. The browser still runs those calls through the same agent bridge. Without a key, the scripted agent is used and the desk makes no model network calls.

Never commit a key or a real `.env`.

## Credit

Tahoe UI is MIT-licensed by Zihan Huang ([z1han.com](https://www.z1han.com), [bravohenry/tahoeui](https://github.com/bravohenry/tahoeui)).
