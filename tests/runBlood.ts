import { execFile } from 'node:child_process';
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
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
    `Package {
    name: "app"
    entry: "app.main"
    deps: [Dep { name: "vena" }]
    ffi: Ffi { symbols: ["print_all"] }
}
`,
  );
  return folder;
}

/** A program that prints each expression: natively its `main`, in WebAssembly its `print_all`. */
function program(expressions: ReadonlyArray<string>): string {
  // One function holding thousands of calls would be slow to compile.
  const lines = expressions.map((it) => `    out.push_str(${it})\n    out.push_byte(0)`);
  const chunks = Array.from({ length: Math.ceil(lines.length / 200) }, (_, i) =>
    lines.slice(i * 200, (i + 1) * 200),
  );
  const functions = chunks.map(
    (chunk, i) => `priv fn part_${i}(mut out: std.bytes.Bytes) {\n${chunk.join('\n')}\n}`,
  );
  return `namespace app

${functions.join('\n\n')}

priv fn printed() -> std.bytes.Bytes {
    let out = std.bytes.Bytes.new()
${chunks.map((_, i) => `    part_${i}(mut out)`).join('\n')}
    out
}

pub fn main() needs { std.sys.Stdio } fails { std.sys.IoError } {
    std.sys.Stdio.write_out(printed())?
}

/// Fills \`out\` and gives the whole length, so a call with no room asks for it.
@export("print_all") pub fn print_all(mut out: [u8]) -> u32 {
    let all = printed()
    let bytes = all.view_of()
    for i in 0..std.num.min(out.len(), bytes.len()) { out[i] = bytes[i] }
    bytes.len().to_u32()
}
`;
}

interface Exports {
  readonly memory: WebAssembly.Memory;
  readonly __wasm_call_ctors?: () => void;
  readonly blood_alloc: (size: number, align: number) => number;
  readonly print_all: (out: number, length: number) => number;
}

async function runNative(folder: string): Promise<string> {
  const { failed, stdout, stderr } = await blood(folder, ['run', '--dev', 'app.main']);
  if (failed) {
    throw new Error(stderr);
  }
  return stdout;
}

async function runWasm(folder: string): Promise<string> {
  const target = ['--target', 'wasm32-unknown-unknown', '--emit', 'cdylib'];
  const { failed, stderr } = await blood(folder, ['build', 'app', ...target, '-o', 'app.wasm']);
  if (failed) {
    throw new Error(stderr);
  }
  // No imports: the messages need nothing of the host.
  const { instance } = await WebAssembly.instantiate(readFileSync(path.join(folder, 'app.wasm')));
  const { memory, __wasm_call_ctors, blood_alloc, print_all } =
    instance.exports as unknown as Exports;
  __wasm_call_ctors?.();
  const length = print_all(0, 0);
  const out = blood_alloc(length, 16);
  print_all(out, length);
  return new TextDecoder().decode(new Uint8Array(memory.buffer, out, length));
}

const RUN = { native: runNative, wasm: runWasm };

export type Target = keyof typeof RUN;

export const TARGETS: ReadonlyArray<Target> = ['native', 'wasm'];

/** What each expression is, as a program built for `target` prints it. */
export async function printAll(
  { folder, target }: { readonly folder: string; readonly target: Target },
  expressions: ReadonlyArray<string>,
): Promise<Array<string>> {
  writeFileSync(path.join(folder, 'app/main.blood'), program(expressions));
  const printed = await RUN[target](folder);
  return printed.split('\0').slice(0, -1);
}

/** What `blood check` prints. */
export async function check(folder: string): Promise<string> {
  const { stdout, stderr } = await blood(folder, ['check']);
  return `${stdout}${stderr}`;
}
