// 让 node 测试能 import 含有 `import { WorkerEntrypoint } from "cloudflare:workers"` 的 worker.js
const { register } = require("node:module");
const shim = "data:text/javascript," + encodeURIComponent("export class WorkerEntrypoint { constructor(ctx, env) { this.ctx = ctx; this.env = env; } }");
const hook = `export async function resolve(s, c, n) { return s === "cloudflare:workers" ? { url: ${JSON.stringify(shim)}, shortCircuit: true } : n(s, c); }`;
register("data:text/javascript," + encodeURIComponent(hook));
