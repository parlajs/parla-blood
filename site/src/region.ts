/** The lines of `source` between `// region: name` and `// endregion`, without their indentation. */
export function region(source: string, name: string): string {
  const lines = source.split('\n');
  const start = lines.findIndex((line) => line.trim() === `// region: ${name}`);
  const end = lines.findIndex((line, at) => at > start && line.trim() === '// endregion');
  if (start < 0 || end < 0) {
    throw new Error(`no region "${name}"`);
  }
  const body = lines.slice(start + 1, end);
  const indent = Math.min(...body.filter(Boolean).map((line) => line.search(/\S/)));
  return body.map((line) => line.slice(indent)).join('\n');
}
