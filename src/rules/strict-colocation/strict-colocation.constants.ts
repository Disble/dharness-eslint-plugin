/** Matches `zod` itself and any `zod/*` subpath import. */
export const zodImportPattern = /^zod(?:\/.*)?$/u;

/** The source files a main module can be: TypeScript, with or without JSX. */
export const mainModulePattern = /\.tsx?$/u;

/** Declaration files hold types by definition, so they are never main modules. */
export const declarationFilePattern = /\.d\.ts$/u;

/** Test files kept beside the source they test. */
export const testFilePattern = /\.test\.tsx?$/u;

/** Fixtures that are invalid on purpose, so a lint run can show them failing. */
export const invalidFixturePattern = /\.invalid\.[jt]sx?$/u;

/** Folders, relative to the project, that hold nothing but tests. */
export const testRoots: readonly string[] = ['src/test/', 'test/'];
