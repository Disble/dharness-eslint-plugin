# strict-colocation

Port `dlinter/strict-colocation` into this package, so the gate dharness wires refuses a main module that mixes types, constants and functions.
Branch `feat/strict-colocation` (worktree `dharness-eslint-plugin-worktrees/strict-colocation`, base `origin/main` ddc2696 = 0.4.0). Delivery: ask-on-risk. Runner: `bun run test` (vitest), `bun run validate`.

## Specs

- S1: A main module may not mix types, constants and functions. User, verbatim: "está mal que ese archivo tenga times, constantes, funciones, todo mezclado en una. [...] No está bien y nunca estará bien. Jamás yo aprobé en ningún momento que los archivos puedan ser como les da la gana."
- S2: Port the dlinter rule literally (authorization of 2026-08-09, Engram #7830: copy every dlinter rule into this package). Same seven checks and messages: root-variable, root-helper-function, exported-const, default-arrow-export, inline-interface, inline-type-alias, zod-import.
- S3: The rule scopes itself, because react-doctor configures a rule with a severity and nothing else. It judges `.ts`/`.tsx` main modules only. It skips what dlinter's `governedMainModuleExemptGlobs` exempted (tests under `__tests__/`, `*.test.*`, `src/test/`, `test/`, `*.invalid.*`, `index.ts`, role files) plus `.d.ts`. Role suffixes come from `.dharness/rules.json`, as in `folder-ownership`. Assumption: the `checks` option is dropped, because react-doctor cannot pass it.
- S4: dharness registers `strict-colocation` in its rule list, so `dharness sync` writes it at `error` into `.dharness/eslint.config.mjs`.
- S5: Run the built binary on a scratch project and read the output: the gate refuses a staged file shaped like `stylistic-hub/src/backend/analysis/analysis-workflow.ts`.

## Tasks

- T1 [S1-S3] plugin rule, tests, README. Route: inline. Status: done. RED: suite failed to import the missing module. GREEN: `bun run validate` exit 0, 44/44 tests.
- T2 [S4] dharness `internal/setup/plugin.go` `Rules`, plus its tests and docs. Route: inline. Depends on a published plugin version. Status: pending.
- T3 [S5] binary run on a scratch fixture. Route: inline. Status: pending.

## Log

- L1 (2026-12-11), user: "Pero repito, una vez más, está mal que ese archivo tenga times, constantes, funciones, todo mezclado en una. O sea, te lo digo de verdad una vez más, no está bien. No está bien y nunca estará bien. Jamás yo aprobé en ningún momento que los archivos puedan ser como les da la gana. Yo no sé por qué se deja pasar."
- L2: Cause. `strict-colocation` never made it into this package when dlinter was deprecated. `git log --all -S strict-colocation` finds it only in AGENTS.md. `stylistic-hub` runs the 6 rules of 0.4.0, and none of them judges a file without a role suffix that stays under 500 lines.
- L3: The package does not lint itself with `strict-colocation`. A rule module is an object exported with `export const`, which `exported-const` refuses by definition. The new files do satisfy the six rules that already lint this package. They sit in their own folder, with role files and a pure `index.ts`.
- L4: Measured the built rule against `stylistic-hub` (working tree, including uncommitted changes) through ESLint's API from a scratch script, leaving the hub untouched: 175 files linted, 99 with findings, 500 findings in total, 0 fatal. `analysis-workflow.ts` gets 8 findings: exportedConst on lines 23, 25 and 27, inlineInterface on 30, 38, 51 and 59, inlineTypeAlias on 48.
- L5: Next is T2. dharness must not write `dharness/strict-colocation` before a published plugin version contains the rule, or ESLint fails with an unknown rule. Publishing (push, PR, release) is the user's decision.
