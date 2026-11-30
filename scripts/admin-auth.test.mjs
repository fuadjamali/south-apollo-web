// Fails when an admin server action could run without a signed-in admin.
//   node --test scripts/admin-auth.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
// The parser that comes with the website's own packages.
const { parse } = createRequire(import.meta.url)("@babel/parser");

const sourceFiles = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? sourceFiles(join(dir, e.name)) : /\.jsx?$/.test(e.name) ? [join(dir, e.name)] : []));

// The first thing an action does: the shared check, or its own session check that stops a visitor.
const CHECKS = [/^\{\s*await requireAdmin\(\);/, /^\{\s*const session = await getServerSession\(authOptions\);\s*if \(!session(\?\.user(\?\.email)?)?\)\s*(\{\s*)?return\b/];

test("every admin server action checks sign-in before anything else", () => {
  const open = [];
  let count = 0;
  for (const path of sourceFiles(join(root, "app", "admin"))) {
    const code = readFileSync(path, "utf8").replace(/\r\n/g, "\n");
    if (!/["']use server["']/.test(code)) continue;
    const name = relative(root, path).replace(/\\/g, "/");
    const program = parse(code, { sourceType: "module", plugins: ["jsx"] }).program;
    // Only a whole file of actions can be checked here, so none may be declared inside a page.
    assert.ok(program.directives.some((d) => d.value.value === "use server"), `${name}: put admin actions in their own "use server" file`);
    for (const node of program.body) {
      if (!node.type.startsWith("Export")) continue;
      const fn = node.declaration;
      assert.ok(fn?.type === "FunctionDeclaration" && fn.async, `${name}: export admin actions as "export async function"`);
      count++;
      if (!CHECKS.some((check) => check.test(code.slice(fn.body.start, fn.body.end)))) open.push(`${name}: ${fn.id.name}`);
    }
  }
  assert.ok(count > 50, `only ${count} admin actions found: has the admin moved?`);
  assert.deepEqual(open, [], "start each of these with: await requireAdmin();");
});

test("the route guard sees every admin address", () => {
  const proxy = readFileSync(join(root, "proxy.js"), "utf8");
  assert.match(proxy.slice(proxy.indexOf("export const config")), /"\/admin\/:path\*"/);
});
