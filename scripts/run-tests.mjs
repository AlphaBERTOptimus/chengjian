// 跑全部检查并汇总：任一文件失败不短路，两个都执行完再报总结果。
// 整体退出码：全部通过为 0，任一失败为 1。
import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const suites = ["account-payment-check.mjs", "self-check.mjs"];
const results = [];

for (const suite of suites) {
  console.log(`\n===== ${suite} =====`);
  const run = spawnSync(process.execPath, [join(here, suite)], { stdio: "inherit" });
  const code = typeof run.status === "number" ? run.status : 1;
  results.push({ suite, code });
}

console.log("\n===== 测试汇总 =====");
for (const { suite, code } of results) {
  console.log(`${code === 0 ? "PASS" : "FAIL"} ${suite} (exit ${code})`);
}
const failed = results.filter(({ code }) => code !== 0);
if (failed.length) {
  console.log(`${failed.length}/${results.length} 个测试文件失败`);
  process.exit(1);
}
console.log("全部测试文件通过");
