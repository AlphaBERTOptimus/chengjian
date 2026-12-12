# 网站诊断与行动计划

自助工具。输入一个公开网址、业务描述、目标客户，以及希望被找到的几个问题。服务会读取有限的公开页面，给出带证据的修改步骤。改页面的是使用的人。人工不是必经步骤。

没有部署到公网。

## 本地运行

需要 Node.js 20 或更新版本。

```bash
npm ci
npm start
```

默认监听 `0.0.0.0:4173`。Render 会设置 `PORT`。浏览器打开 `http://127.0.0.1:4173/`，英文在 `/en/`，虚构示例在 `/sample`。

```bash
npm test
```

测试包含规则、SSRF（确认不会去连本机端口）、以及对本机服务发起的两次真实诊断：`https://example.com/` 和 Google 的生成式搜索说明页。

## 部署到 Render

仓库根目录有 `render.yaml`：Node Web Service，`plan: free`，构建 `npm ci`，启动 `npm start`，健康检查 `GET /health`。

把仓库接到 Render 支持的 Git 主机后，可以用这份 Blueprint。应用 Blueprint 会创建服务。这次没有应用，也没有部署。

部署前在 Render 里填写 `SITE_URL`（公开原点，不要末尾斜杠）。不填时，规范链接、sitemap 和 llms.txt 使用占位原点 `https://example.com`。

免费 Web Service 空闲后会休眠，下次访问再冷启动。健康检查只返回 `ok`，不抓取外部网站。

## 真实和占位

真实、已经接上的：

- 免费诊断会抓取对方公开页面（最多 5 个地址：首页、robots.txt、sitemap、llms.txt、一个站内页），遵守 robots.txt，限制体积和超时。
- 内网、本机、非 http(s)、非默认端口、带令牌的查询参数会在连接前拒绝。
- 诊断结果来自这次读到的标题、meta、h1、canonical 语法、JSON-LD 的 JSON 语法、robots、sitemap、llms.txt、静态 HTML 提取文本和 HTML 体积。JavaScript 不执行。
- 日志只有事件名，不记网址和正文。结果不落盘。速率计数只在内存里保留 IP 和时间。
- 诚实说明引用的是 Google Search Central 这篇仍可打开的文档：<https://developers.google.com/search/docs/fundamentals/ai-optimization-guide>。其中写明生成式搜索沿用核心搜索系统，没有专门的 schema.org 标记，Google Search 也不使用 LLMs.txt。

占位、尚未接上的：

- `SITE_URL` 默认 `https://example.com`。
- 「按次」「订阅」价格是「待定」，「解锁完整报告」是「即将开放」，没有结账。
- 没有搜索数据，所以不判断排名或流量。
- 诊断本身不去问 AI。提及采样只在配置了下面的密钥和模型时开放：每个问题向每个勾选的接口问一次，不启用联网搜索，服务器不保存品牌名和问题。没有定时监测。

## 提及采样的环境变量

只有密钥和模型都填写的接口会出现在页面上。都没填时，页面显示「监测暂未开放」。

| 接口 | 地址 | 密钥 | 模型 |
| --- | --- | --- | --- |
| OpenAI | `https://api.openai.com/v1` | `OPENAI_API_KEY` | `OPENAI_MODEL` |
| DeepSeek | `https://api.deepseek.com` | `DEEPSEEK_API_KEY` | `DEEPSEEK_MODEL` |
| Kimi | `https://api.moonshot.cn/v1` | `MOONSHOT_API_KEY` | `MOONSHOT_MODEL` |
| 豆包 | `https://ark.cn-beijing.volces.com/api/v3` | `ARK_API_KEY` | `ARK_MODEL` |
| 通义千问 | `https://dashscope.aliyuncs.com/compatible-mode/v1` | `DASHSCOPE_API_KEY` | `DASHSCOPE_MODEL` |

`MONITOR_DAILY_CALLS` 默认 200，是全站每天的接口调用上限。每个 IP 每 10 分钟最多 2 次采样。Kimi 英文文档也写了 `https://api.moonshot.ai/v1`；这里用的是 `api.moonshot.cn`。
- `/sample` 里的甲乙灯具是虚构示例，不是客户，复测对照也是编的。

## 额度

每次最多 5 个公开地址。每个 IP 每 10 分钟最多 6 次（复测计入）。免费结果最多展开 3 条，其中 1 条有完整草稿，草稿只用提交的事实。支持范围是使用和故障，不是不限次数的代改。

## 界面组件

`src/ui/components.mjs` 输出任务进度、报告、行动卡和价格，并带 `data-component`。后续如果和智能体评测产品共用一个企业工具站，可以复用这些标记和同一套字段：发现、证据、修改任务、草稿、执行角色、验收、复测。
