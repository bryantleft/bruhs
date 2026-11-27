export interface NativeRule {
  readonly pattern: RegExp;
  readonly fix: string;
  readonly codeOnly?: boolean;
  readonly skip?: string | readonly string[];
  readonly decodesEscapes?: boolean;
}
export const THEME_RULES: readonly NativeRule[];
export const SEPARATORS: NativeRule;
export function filesWith(dir: string, extension: string): Generator<string>;
export function swiftFiles(dir: string): Generator<string>;
export function lintFile(file: string, rules: readonly NativeRule[]): string[];
