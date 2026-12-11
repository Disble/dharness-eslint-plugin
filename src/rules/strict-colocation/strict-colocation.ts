import { createVisitor, isMainModule } from './strict-colocation.helpers.js';

import type { Rule } from 'eslint';

/**
 * Strict Colocation Rule: a main module exports named functions and delegates
 * every other declaration kind to its role file — constants to
 * `*.constants.ts`, helpers to `*.helpers.ts`, types to `*.types.ts`, and Zod
 * schemas to `*.schema.ts`.
 *
 * Ported from dlinter-ts-react (MIT), which this package supersedes. It is
 * the rule that keeps a file from becoming a mix: without it, a module under
 * the line ceiling can hold types, constants, helpers and its function at
 * once, and every other rule here passes it. `role-file-shape` judges a file
 * once it is split; this one is what makes the split happen.
 *
 * It guards its own scope — tests, barrels, role files and declaration files
 * return early whatever globs point at it — so a config that aims it at every
 * file still behaves.
 */
export const strictColocation: Rule.RuleModule = {
  meta: {
    type: 'problem',
    docs: {
      description: 'enforce role-file colocation for declarations in main modules',
    },
    messages: {
      rootVariable:
        'Strict Colocation: root-level variables are forbidden in governed modules. Move constants to *.constants.ts and helper state into the function body.',
      rootHelperFunction:
        'Strict Colocation: root-level helper functions are forbidden in governed modules. Move them to *.helpers.ts.',
      exportedConst:
        'Strict Colocation: export governed main modules as named function declarations, not root-level consts.',
      defaultArrowExport: 'Strict Colocation: export governed main modules as named function declarations.',
      inlineInterface: 'Strict Colocation: interfaces must be declared in a separate *.types.ts file.',
      inlineTypeAlias: 'Strict Colocation: type aliases must be declared in a separate *.types.ts file.',
      zodImport: 'Strict Colocation: Zod schemas must live in a dedicated *.schema.ts file.',
    },
    schema: [],
  },
  create(context) {
    if (!isMainModule(context.filename, context.cwd)) return {};

    return createVisitor(context);
  },
};
