import { execFile } from 'node:child_process';
import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const root = path.dirname(import.meta.dirname);

interface Result {
  readonly failed: boolean;
  readonly stdout: string;
  readonly stderr: string;
}

async function blood(folder: string, args: Array<string>): Promise<Result> {
  const { promise, resolve } = Promise.withResolvers<Result>();
  const options = { cwd: folder, maxBuffer: 64 * 1024 * 1024 };
  execFile('blood', args, options, (error, stdout, stderr) => {
    resolve({ failed: error !== null, stdout, stderr: stderr || (error?.message ?? '') });
  });
  return promise;
}

/** A Blood project named `app` under `.tmp/`, beside a copy of the runtime. */
export function createProject(name: string): string {
  const folder = path.join(root, '.tmp', name);
  rmSync(folder, { recursive: true, force: true });
  mkdirSync(path.join(folder, 'app'), { recursive: true });
  cpSync(path.join(root, 'runtime'), path.join(folder, 'vena'), { recursive: true });
  writeFileSync(path.join(folder, 'workspace.blood'), 'Workspace { members: ["app", "vena"] }\n');
  writeFileSync(
    path.join(folder, 'app/package.blood'),
    'Package { name: "app", entry: "app.main", deps: [Dep { name: "vena" }] }\n',
  );
  return folder;
}

/** A `main` printing each expression, and running it: what they printed, in order. */
export async function printAll(folder: string, expressions: Array<string>): Promise<Array<string>> {
  // One function holding thousands of calls would be slow to compile.
  const lines = expressions.map((it) => `    out.push_str(${it})\n    out.push_byte(0)`);
  const chunks = Array.from({ length: Math.ceil(lines.length / 200) }, (_, i) =>
    lines.slice(i * 200, (i + 1) * 200),
  );
  const functions = chunks.map(
    (chunk, i) => `priv fn part_${i}(mut out: std.bytes.Bytes) {\n${chunk.join('\n')}\n}`,
  );
  const calls = chunks.map((_, i) => `    part_${i}(mut out)`);
  writeFileSync(
    path.join(folder, 'app/main.blood'),
    `namespace app

${functions.join('\n\n')}

pub fn main() needs { std.sys.Stdio } fails { std.sys.IoError } {
    let out = std.bytes.Bytes.new()
${calls.join('\n')}
    std.sys.Stdio.write_out(out)?
}
`,
  );
  const { failed, stdout, stderr } = await blood(folder, ['run', '--dev', 'app.main']);
  if (failed) {
    throw new Error(stderr);
  }
  return stdout.split('\0').slice(0, -1);
}

/** What `blood check` prints. */
export async function check(folder: string): Promise<string> {
  const { stdout, stderr } = await blood(folder, ['check']);
  return `${stdout}${stderr}`;
}
