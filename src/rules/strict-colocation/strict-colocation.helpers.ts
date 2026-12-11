import path from 'node:path';

import { readThresholds } from '../../thresholds.js';
import {
  declarationFilePattern,
  invalidFixturePattern,
  mainModulePattern,
  testFilePattern,
  testRoots,
  zodImportPattern,
} from './strict-colocation.constants.js';

import type { Rule } from 'eslint';
import type { Program } from 'estree';

/**
 * Whether a file is a main module, the only kind of file this rule judges.
 *
 * dlinter chose the files with globs. Under react-doctor a rule's
 * configuration is a severity and nothing else, so the rule has to choose
 * them itself: everything dlinter exempted stays exempt — tests, invalid
 * fixtures, `index.ts` barrels and role files — plus declaration files, which
 * can hold nothing but types. Role suffixes come from `.dharness/rules.json`,
 * as in `folder-ownership`, so a role a project invents is still a role.
 */
export function isMainModule(filename: string, cwd: string): boolean {
  const baseName = path.basename(filename);
  const relative = path.relative(cwd, filename).split(path.sep).join('/');
  const { roleSuffixes } = readThresholds(filename);

  return (
    mainModulePattern.test(baseName) &&
    !declarationFilePattern.test(baseName) &&
    !testFilePattern.test(baseName) &&
    !invalidFixturePattern.test(baseName) &&
    baseName !== 'index.ts' &&
    !roleSuffixes.some((suffix) => baseName.endsWith(suffix)) &&
    !relative.split('/').includes('__tests__') &&
    !testRoots.some((root) => relative.startsWith(root))
  );
}

/**
 * Collects every identifier a module exports through specifier statements —
 * `export default App` and `export { App }` — so root function declarations
 * exported that way are recognized as main modules rather than helpers.
 */
export function collectSpecifierExportedNames(program: Program): Set<string> {
  const names = new Set<string>();

  for (const statement of program.body) {
    if (statement.type === 'ExportDefaultDeclaration' && statement.declaration.type === 'Identifier') {
      names.add(statement.declaration.name);
    }

    if (statement.type === 'ExportNamedDeclaration' && statement.declaration === null) {
      for (const specifier of statement.specifiers) {
        if (specifier.local.type === 'Identifier') {
          names.add(specifier.local.name);
        }
      }
    }
  }

  return names;
}

/**
 * The visitor for every check dlinter's rule ran: each declaration kind a main
 * module may not hold is reported where it stands.
 *
 * dlinter's `checks` option, which narrowed the set for some files, is gone:
 * react-doctor cannot pass options, and the files it served are the ones
 * `isMainModule` now skips.
 */
export function createVisitor(context: Rule.RuleContext): Rule.RuleListener {
  return {
    'Program > VariableDeclaration': (node: Rule.Node) => {
      context.report({ node, messageId: 'rootVariable' });
    },
    // Any unexported root-level function is a helper. Inline-exported main
    // functions live under ExportNamedDeclaration and never match here;
    // specifier exports (`export default App`, `export { App }`) leave the
    // declaration directly under Program, so they are resolved by name.
    // Capitalized "private components" are not an exception.
    'Program > FunctionDeclaration': (node: Rule.Node) => {
      if (node.type === 'FunctionDeclaration' && node.parent.type === 'Program') {
        const exportedNames = collectSpecifierExportedNames(node.parent);

        if (node.id !== null && exportedNames.has(node.id.name)) {
          return;
        }
      }

      context.report({ node, messageId: 'rootHelperFunction' });
    },
    'Program > ExportNamedDeclaration > VariableDeclaration': (node: Rule.Node) => {
      context.report({ node, messageId: 'exportedConst' });
    },
    'Program > ExportDefaultDeclaration > ArrowFunctionExpression': (node: Rule.Node) => {
      context.report({ node, messageId: 'defaultArrowExport' });
    },
    TSInterfaceDeclaration: (node: Rule.Node) => {
      context.report({ node, messageId: 'inlineInterface' });
    },
    TSTypeAliasDeclaration: (node: Rule.Node) => {
      context.report({ node, messageId: 'inlineTypeAlias' });
    },
    ImportDeclaration: (node: Rule.Node) => {
      if (node.type === 'ImportDeclaration' && zodImportPattern.test(String(node.source.value))) {
        context.report({ node, messageId: 'zodImport' });
      }
    },
  };
}
