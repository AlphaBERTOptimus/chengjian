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
占位、尚未接上的：

- `SITE_URL` 默认 `https://example.com`。
- 三档价格：按次诊断 ¥980 / 次（海外 $139），专业版 ¥2,480 / 月（海外 $349），终极提升版 ¥4,980 / 次（海外 $699）。没有在线支付，用「申请购买」发邮件。批量网址、历史记录和定期复测仍是计划中。
- 没有搜索数据，所以不判断排名或流量。
- 诊断本身不去问 AI。提及采样只在配置了下面的密钥和模型时开放：每个问题向每个勾选的接口问一次，不启用联网搜索，服务器不保存品牌名和问题。没有定时监测。

## 提及采样的环境变量

只有密钥和模型都填写的接口会出现在采样表里。都没填时，工具区显示「暂未开放：等待配置接口」，不显示编造结果。

| 接口 | 地址 | 密钥 | 模型 | 用途 |
| --- | --- | --- | --- | --- |
| OpenAI | `https://api.openai.com/v1` | `OPENAI_API_KEY` | `OPENAI_MODEL` | 品牌词、出现次数、提示词、意图、情感 |
| DeepSeek | `https://api.deepseek.com` | `DEEPSEEK_API_KEY` | `DEEPSEEK_MODEL` | 同上，不联网 |
| Kimi 对话 | `https://api.moonshot.cn/v1` | `MOONSHOT_API_KEY` | `MOONSHOT_MODEL` | 同上，不联网 |
| Kimi 引用 | `https://api.moonshot.ai/v1/responses` | `MOONSHOT_API_KEY` | `MOONSHOT_MODEL` | 引用页。联网工具 `web_search`，来源字段 `web_search_call.action.sources` |
| 豆包 | `https://ark.cn-beijing.volces.com/api/v3` | `ARK_API_KEY` | `ARK_MODEL` | 品牌词、出现次数、提示词、意图、情感 |
| 通义千问 | `https://dashscope.aliyuncs.com/compatible-mode/v1` | `DASHSCOPE_API_KEY` | `DASHSCOPE_MODEL` | 同上，不联网 |
| Perplexity Sonar | `https://api.perplexity.ai` | `PERPLEXITY_API_KEY` | `PERPLEXITY_MODEL` | 引用页。读 `citations` 和 `search_results[].url` |

真假爬虫识别不需要这些密钥。IP 段来自 OpenAI 的 `gptbot.json`、`searchbot.json`、`chatgpt-user.json`，Google 的 `googlebot.json` 和 `special-crawlers.json`，Bing 的 `bingbot.json`，Perplexity 的 `perplexitybot.json` 和 `perplexity-user.json`。首页上的爬虫抓取检测默认不显示；只有 `ENABLE_CRAWLER_TOOL=1` 时，`/api/crawlers` 和对应表单才重新打开。

`MONITOR_DAILY_CALLS` 默认 200，是品牌词、出现次数、引用页、提示词、意图和情感共用的每天调用上限。每个 IP 每 10 分钟最多 2 次。不联网的 Kimi 对话用 `api.moonshot.cn`；引用页用文档里的 `api.moonshot.ai`。
- `/sample` 里的晨曦鲍鱼饭是虚构示例，不是客户，复测对照也是编的。

## 额度

每次最多 5 个公开地址。每个 IP 每 10 分钟最多 6 次（复测计入）。免费结果最多展开 3 条，其中 1 条有完整草稿，草稿只用提交的事实。支持范围是使用和故障，不是不限次数的代改。

## 界面组件

`src/ui/components.mjs` 输出任务进度、报告、行动卡和价格，并带 `data-component`。后续如果和智能体评测产品共用一个企业工具站，可以复用这些标记和同一套字段：发现、证据、修改任务、草稿、执行角色、验收、复测。
