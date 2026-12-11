import path from 'node:path';

import parser from '@typescript-eslint/parser';
import { RuleTester } from 'eslint';
import { describe, it } from 'vitest';

import { strictColocation } from '../strict-colocation/index.js';

/**
 * A tester that also parses JSX, because the main modules this rule judges
 * include components.
 */
const tester = new RuleTester({
  languageOptions: {
    parser,
    ecmaVersion: 2023,
    sourceType: 'module',
    parserOptions: { ecmaFeatures: { jsx: true } },
  },
});

/** A main module somewhere in a project, the file this rule exists for. */
const main = path.join(process.cwd(), 'src/feature/badge.tsx');

/** Names a file in the same folder as `main`. */
const sibling = (name: string): string => path.join(path.dirname(main), name);

/** Source that breaks every check at once, for the files the rule must skip. */
const everything = `
  import { z } from 'zod';
  interface Props { readonly label: string }
  type Tone = 'info' | 'error';
  const cache = new Map<string, string>();
  function helper() { return 1; }
  export const Badge = () => null;
  export default () => null;
`;

describe('strict-colocation', () => {
  it('judges main modules and skips every other file', () => {
    tester.run('strict-colocation', strictColocation, {
      valid: [
        {
          name: 'a named exported component with no root-level declarations',
          filename: main,
          code: `
          export function StatusBadge({ label }: Readonly<StatusBadgeProps>) {
            return <span>{label}</span>;
          }
        `,
        },
        {
          name: 'a root function exported by export default specifier is the main module',
          filename: main,
          code: `
          function App() {
            return <span />;
          }

          export default App;
        `,
        },
        {
          name: 'a root function exported by named specifier is not a helper',
          filename: main,
          code: `
          function Badge() {
            return <span />;
          }

          export { Badge };
        `,
        },
        ...[
          'badge.types.ts',
          'badge.constants.ts',
          'badge.helpers.ts',
          'badge.schema.ts',
          'index.ts',
          'badge.d.ts',
          'badge.test.ts',
          'badge.test.tsx',
          'badge.invalid.ts',
          '__tests__/badge.ts',
        ].map((name) => ({
          name: `skips ${name}`,
          filename: sibling(name),
          code: everything,
        })),
        {
          name: 'skips a JavaScript file',
          filename: sibling('badge.js'),
          code: 'const cache = new Map(); function helper() { return 1; } export const Badge = () => null;',
        },
        ...['src/test/setup.ts', 'test/setup.ts'].map((name) => ({
          name: `skips ${name}`,
          filename: path.join(process.cwd(), name),
          code: everything,
        })),
      ],
      invalid: [
        {
          name: 'a root-level variable',
          filename: main,
          code: `
          const cache = new Map<string, string>();

          export function Badge() {
            return <span>{cache.size}</span>;
          }
        `,
          errors: [{ messageId: 'rootVariable' }],
        },
        {
          name: 'a root-level helper function',
          filename: main,
          code: `
          function formatLabel(label: string) {
            return label.trim();
          }

          export function Badge() {
            return <span>{formatLabel('x')}</span>;
          }
        `,
          errors: [{ messageId: 'rootHelperFunction' }],
        },
        {
          name: 'an unexported capitalized root function is a helper too',
          filename: main,
          code: `
          function NavItem() {
            return <li />;
          }

          export function AppLayout() {
            return <nav><NavItem /></nav>;
          }
        `,
          errors: [{ messageId: 'rootHelperFunction' }],
        },
        {
          name: 'a main module exported as a root-level const',
          filename: main,
          code: 'export const Badge = () => <span />;',
          errors: [{ messageId: 'exportedConst' }],
        },
        {
          name: 'a default-exported arrow function',
          filename: main,
          code: 'export default () => <span />;',
          errors: [{ messageId: 'defaultArrowExport' }],
        },
        {
          name: 'an inline interface',
          filename: main,
          code: `
          interface BadgeProps {
            readonly label: string;
          }

          export function Badge({ label }: Readonly<BadgeProps>) {
            return <span>{label}</span>;
          }
        `,
          errors: [{ messageId: 'inlineInterface' }],
        },
        {
          name: 'an inline type alias',
          filename: main,
          code: `
          type BadgeTone = 'info' | 'error';

          export function Badge() {
            return <span />;
          }
        `,
          errors: [{ messageId: 'inlineTypeAlias' }],
        },
        {
          name: 'a zod import outside a *.schema.ts file',
          filename: sibling('use-season-form.ts'),
          code: `
          import { z } from 'zod';

          export function useSeasonForm() {
            return z.object({});
          }
        `,
          errors: [{ messageId: 'zodImport' }],
        },
        {
          name: 'a module shaped like the one that started this: types, constants and functions in one file',
          filename: sibling('analysis-workflow.ts'),
          code: `
          export const ANALYSIS_WORKFLOW = 'analysis';
          export interface AnalysisInput { analysisId: string }
          type PartOutput = { suggestions: string[] } | null;
          interface ProfileInput { analysisId: string }
          export interface AnalysisWorkflowDeps { llm: unknown }
          export function analyzePartWorkflow(deps: AnalysisWorkflowDeps): PartOutput {
            return null;
          }
        `,
          errors: [
            { messageId: 'exportedConst' },
            { messageId: 'inlineInterface' },
            { messageId: 'inlineTypeAlias' },
            { messageId: 'inlineInterface' },
            { messageId: 'inlineInterface' },
          ],
        },
      ],
    });
  });
});
