# 网站诊断与行动计划

自助工具。输入一个公开网址、业务描述、目标客户，以及希望被找到的几个问题。服务会读取有限的公开页面，给出带证据的修改步骤。改页面的是使用的人。人工不是必经步骤。

已部署在 Render（https://chengjian.onrender.com/）。

## 本地运行

需要 Node.js 20 或更新版本。

```bash
npm ci
npm start
```

默认监听 `0.0.0.0:4173`。Render 会设置 `PORT`。浏览器打开 `http://127.0.0.1:4173/`，英文在 `/en/`，虚构示例在 `/sample`。

```bash
npm test
npm run test:account
```

`npm test` 先跑账号/收款离线测试，再跑原有自检（含规则、SSRF，以及对本机服务发起的两次真实诊断：`https://example.com/` 和 Google 的生成式搜索说明页，需要联网）。只想离线验证账号与收款，用 `npm run test:account`。

## 部署到 Render

仓库根目录有 `render.yaml`：Node Web Service，`plan: free`，构建 `npm ci`，启动 `npm start`，健康检查 `GET /health`。生产必须在 Render 建 Postgres 并把连接串填到 `DATABASE_URL`；没填时数据写本地 JSON 文件，重启或重新部署会丢，账号和订单不能这样跑。

把仓库接到 Render 支持的 Git 主机后，可以用这份 Blueprint。应用 Blueprint 会创建服务。这次没有应用，也没有部署。

部署前在 Render 里填写 `SITE_URL`（公开原点，不要末尾斜杠）。不填时，规范链接、sitemap 和 llms.txt 使用占位原点 `https://example.com`。

免费 Web Service 空闲后会休眠，下次访问再冷启动。健康检查只返回 `ok`，不抓取外部网站。Creem / Stripe webhook 在冷启动期间可能延迟，对方会重试，回调处理是幂等的。

## 真实和占位

真实、已经接上的：

- 免费检测会抓取对方公开页面（最多 5 个地址：首页、robots.txt、sitemap、llms.txt、一个站内页；robots 先行，其余并行），遵守 robots.txt，限制体积和超时；同时把买家问题发给 DeepSeek、豆包、通义千问（qwen-plus）、智谱 GLM 各问 1 次（与抓取并行，单家超时 14 秒、采样整体 25 秒截断），看回答里有没有提到表单里填的品牌。没配密钥、超时或报错的引擎标「未测」并说明原因，绝不编造提及结果；这四家是模型记忆型、不联网，结果页会标注口径（每家问 1 次、问句、提问时间）。
- 内网、本机、非 http(s)、非默认端口、带令牌的查询参数会在连接前拒绝。
- 诊断结果来自这次读到的标题、meta、h1、canonical 语法、JSON-LD 的 JSON 语法、robots、sitemap、llms.txt、静态 HTML 提取文本和 HTML 体积。JavaScript 不执行。
- 日志只有事件名和分段耗时（抓取/采样/总时长毫秒数），不记网址、品牌、问题和正文。免费诊断结果不落盘；监测项目、账号、订单会存进数据库（或本地 JSON）。速率计数只在内存里保留 IP 和时间。
- 邮箱账号：注册 / 登录 / 退出（`/register`、`/login`、`/account`），密码 scrypt 哈希，session 只存哈希。登录着新建的监测项目自动绑账户，旧的链接项目可在账户页认领。
- 邮箱验证与找回密码：注册后自动发验证邮件（`/verify-email` 落地页点确认才消费一次性 token，24 小时有效），账户页显示验证状态并可重发（60 秒间隔、每日上限）；未验证不阻断登录与付费。`/forgot-password` 提交邮箱发重置链接（1 小时、一次性，响应不泄露邮箱是否注册；纯手机号账号提示用验证码登录），`/reset-password` 设置新密码后所有 session 失效。token 只存 SHA-256 哈希。发信走 Resend（`MAIL_PROVIDER=resend` + `RESEND_API_KEY` + `MAIL_FROM`），未配置时明确返回 503 不假装发送；本地可用 `MAIL_PROVIDER=dev` + `MAIL_DEV_ENABLED=1` 把链接打印到控制台（生产拒绝）。链接 origin 优先 `APP_BASE_URL` / `SITE_URL`，生产没配就不发信，避免 Host 头注入。
- 手机号验证码登录：登录页有「手机号验证码」tab，未注册手机号验证通过自动建号，已注册直接登录；邮箱账号可在账户页绑定/换绑手机号，手机号唯一。验证码 6 位、5 分钟有效、哈希存储、单码最多试 5 次、60 秒重发间隔、同手机号每日上限、同 IP 限流。短信走阿里云或腾讯云（`SMS_PROVIDER` 选择），未配置时明确返回 503 不假装发送；本地可用 `SMS_DEV_CODE` 固定码（需 `SMS_DEV_CODE_ENABLED=1` 显式开启，生产环境拒绝）。
- 档位只能由支付成功回调（或对公转账人工确认）开通，项目页不能自助切档。试用 7 天到期后有效档位降为已到期，监测运行会被拦。
占位、尚未接上的：

- `SITE_URL` 默认 `https://example.com`。
- 监测四档和按次诊断的价格都在 `src/plans.mjs`，结账金额以服务端为准。美元默认走 Creem（MoR，个人可开户），Stripe 为可选渠道，两条代码路径都已接通，填密钥与产品 ID 后可用；人民币微信支付 / 支付宝是骨架，商户资质与签名接入前明确返回未配置 / 待接入，不会伪造支付成功；人民币可先走对公转账，管理员核对到账后用口令确认开通。邮箱验证 / 找回密码代码已接通（Resend），填密钥并完成域名 DNS 验证后可用，未配时明确提示未开通。加购额度只有数量、没有定价，暂不开放下单。
- 没有搜索数据，所以不判断排名或流量。
- 免费检测的 AI 提及采样只在配置了下面四家国内引擎的密钥和模型时真问（豆包还需 `ARK_MODEL`）；没配齐的引擎在结果页标「未测」，页面检查照常。免费采样每 IP 每天最多 3 次（Asia/Shanghai 自然日），超了结果页明说用完并引导注册，页面检查本身不计入这 3 次、照常运行；采样调用同时计入 `MONITOR_DAILY_CALLS` 每日总预算。其他提及采样工具只在配置了下面的密钥和模型时开放：免费工具每个问题向每个勾选的接口问一次；付费监测每题每家 AI 采样 3 次聚合，目标国家/语言以买家身份注入提问（系统提示，非当地 IP 实测）。共 7 家 AI：Perplexity、Gemini（及模型名带 search 的 ChatGPT）是联网搜索型、带引用；普通 ChatGPT、DeepSeek、Kimi、豆包、通义是模型记忆型、不联网。声量份额按品牌提及占全部被监测品牌提及计算；情感用外贸/B2B 词表判定并展示原句。额度按 AI 加权（中文 1、Gemini/普通 ChatGPT 2、Perplexity 3、联网 ChatGPT 4），一组 3 次采样按权重 2 倍收费，整组无回答不收费。原始答案可在报告页下钻查看，方法论页 `/methodology`（英文 `/en/methodology`）向用户讲清采集方式与局限。MCP 接入、AI 爬虫分类与引荐归因尚未开放（定价页已标注），访客埋点只计数，CSV 可导入 Looker Studio（无官方连接器）。监测项目会保存品牌、问题和结果；定时监测走 `POST /api/cron/daily`（需 `CRON_SECRET`）。

## 提及采样的环境变量

只有密钥和模型都填写的接口会出现在采样表里。都没填时，工具区显示「暂未开放：等待配置接口」，不显示编造结果。

| 接口 | 地址 | 密钥 | 模型 | 用途 |
| --- | --- | --- | --- | --- |
| OpenAI | `https://api.openai.com/v1` | `OPENAI_API_KEY` | `OPENAI_MODEL` | 品牌词、出现次数、提示词、意图、情感 |
| DeepSeek | `https://api.deepseek.com` | `DEEPSEEK_API_KEY` | `DEEPSEEK_MODEL` | 同上，不联网 |
| Kimi 对话 | `https://api.moonshot.cn/v1` | `MOONSHOT_API_KEY` | `MOONSHOT_MODEL` | 同上，不联网 |
| Kimi 引用 | `https://api.moonshot.ai/v1/responses` | `MOONSHOT_API_KEY` | `MOONSHOT_MODEL` | 引用页。联网工具 `web_search`，来源字段 `web_search_call.action.sources` |
| 豆包 | `https://ark.cn-beijing.volces.com/api/v3` | `ARK_API_KEY` | `ARK_MODEL` | 品牌词、出现次数、提示词、意图、情感 |
| 通义千问 | `https://dashscope.aliyuncs.com/compatible-mode/v1` | `DASHSCOPE_API_KEY` | `DASHSCOPE_MODEL`（免费检测固定问 qwen-plus） | 同上，不联网 |
| 智谱 GLM | `https://open.bigmodel.cn/api/paas/v4` | `GLM_API_KEY` | `GLM_MODEL` | 同上，不联网 |
| Perplexity Sonar | `https://api.perplexity.ai` | `PERPLEXITY_API_KEY` | `PERPLEXITY_MODEL` | 引用页。读 `citations` 和 `search_results[].url` |

真假爬虫识别不需要这些密钥。IP 段来自 OpenAI 的 `gptbot.json`、`searchbot.json`、`chatgpt-user.json`，Google 的 `googlebot.json` 和 `special-crawlers.json`，Bing 的 `bingbot.json`，Perplexity 的 `perplexitybot.json` 和 `perplexity-user.json`。首页上的爬虫抓取检测默认不显示；只有 `ENABLE_CRAWLER_TOOL=1` 时，`/api/crawlers` 和对应表单才重新打开。

`MONITOR_DAILY_CALLS` 默认 200，是品牌词、出现次数、引用页、提示词、意图和情感共用的每天调用上限。每个 IP 每 10 分钟最多 2 次。不联网的 Kimi 对话用 `api.moonshot.cn`；引用页用文档里的 `api.moonshot.ai`。
- `/sample` 里的远帆照明是虚构示例，不是客户，复测对照也是编的。

## 额度

每次最多 5 个公开地址。页面检查每个 IP 每 10 分钟最多 6 次（复测计入）；AI 提及采样每 IP 每天最多 3 次，超了只停采样、页面检查照常，结果页明说并引导注册。免费结果最多展开 3 条，其中 1 条有完整草稿，草稿只用提交的事实。支持范围是使用和故障，不是不限次数的代改。

## 界面组件

`src/ui/components.mjs` 输出任务进度、报告、行动卡和价格，并带 `data-component`。后续如果和智能体评测产品共用一个企业工具站，可以复用这些标记和同一套字段：发现、证据、修改任务、草稿、执行角色、验收、复测。

## 账号与收款配置

环境变量清单见 `.env.example`，Render 占位见 `render.yaml`。要点：

- `DATABASE_URL`：生产必填（Postgres）。表会在启动时自动建（`cj_users`、`cj_sessions`、`cj_orders`、`cj_subscriptions`、`cj_webhook_events` 等）。
- `SITE_URL`：公开原点，不要末尾斜杠。Creem / Stripe 回跳、cookie Secure 判断、邮箱验证/找回密码链接都用它（邮件链接也可单独配 `APP_BASE_URL`，优先级更高；生产两者都没配时账号邮件明确不发送）。
- 美元 Creem（默认渠道）：个人可开户，Creem 作为销售方（MoR）收款并处理海外税务，结算到支付宝/银行卡。开通顺序：① creem.io 注册并完成 KYC；② 在 dashboard 建 9 个产品，价格必须与 `src/plans.mjs` 一致——lite $49/月、$499.80/年，standard $189/月、$1,927.80/年，premium $499/月、$5,089.80/年，enterprise $1,489/月、$15,187.80/年，按次诊断 $139（one-time）；订阅产品 billing period 分别选 monthly/yearly，tax mode 建议选 inclusive（客户实付就是标价，税从价内出）；③ Developers 里建 webhook，地址 `$SITE_URL/api/webhooks/creem`，事件至少勾 `checkout.completed`、`subscription.active`、`subscription.paid`、`subscription.trialing`、`subscription.scheduled_cancel`、`subscription.canceled`、`subscription.expired`、`subscription.unpaid`、`subscription.paused`、`subscription.past_due`、`refund.created`、`dispute.created`；④ 把 `CREEM_API_KEY`、`CREEM_WEBHOOK_SECRET` 和 9 个 `CREEM_PRODUCT_*` 产品 ID 填进 env。先用 test mode 的 key（`creem_test_` 前缀自动走 `test-api.creem.io`）和 test 产品联调一遍结账+webhook，再换 live key 与 live 产品 ID。店铺审核（live 收款开通）前确认：隐私政策（`/privacy`、`/en/privacy`）、服务条款（`/terms`、`/en/terms`）、退款说明（`/refund`、`/en/refund`）已上线且页脚可达，支持邮箱可用，改用自定义域名（不要只用 onrender 子域名），价格页与结账产品名/价格对得上。官方文档：https://docs.creem.io/features/checkout/checkout-api 、https://docs.creem.io/code/webhooks 、https://docs.creem.io/api-reference/introduction 。
- 美元 Stripe（可选渠道，有海外主体时用）：填 `STRIPE_SECRET_KEY` 和 `STRIPE_WEBHOOK_SECRET`。在 Stripe 后台把 webhook 地址设为 `$SITE_URL/api/webhooks/stripe`，至少勾 `checkout.session.completed`、`checkout.session.expired`、`invoice.paid`、`customer.subscription.updated`、`customer.subscription.deleted`。价格默认用 `plans.mjs` 金额动态建价（price_data）；想用后台建好的 Price，填 `STRIPE_PRICE_<档位>_<MONTHLY|YEARLY>`。
- 人民币对公转账：填 `MANUAL_PAYMENT_INSTRUCTIONS`（给用户看的转账说明）和 `ADMIN_TOKEN`（管理员口令）。用户下单后订单是 `pending_manual`，核对到账后调用 `POST /api/admin/orders/<订单号>/confirm-manual`，请求头带 `x-admin-token: <ADMIN_TOKEN>`，才会开通。没填 `ADMIN_TOKEN` 时确认接口一律拒绝。
- 人民币微信支付 / 支付宝：需要先有商户资质（微信支付商户号 + APIv3 密钥 + 商户证书，支付宝开放平台应用 + 密钥），再补下单签名与回调验签（`src/billing.mjs` 里有 TODO）。在此之前账户页会明确提示未开通，不会扣款。
- 旧项目迁移：以前靠邮件开通、只有 `plan` 字段没有权益记录的项目，会按试用窗口判断，窗口过了显示已到期。给这类客户补一笔对公转账订单并确认，或直接在数据库里补 `billing.currentPeriodEnd`，即可恢复。

- 手机号短信登录：开通需要营业执照（个体户即可）。顺序：① 阿里云或腾讯云开通短信服务并做企业/个体户实名认证；② 申请短信签名（如「澄见」，提交营业执照等资质材料审核）；③ 申请验证码模板，正文只含一个变量（阿里云 `${code}` / 腾讯云 `{1}`，如「您的验证码是 ${code}，5 分钟内有效，请勿泄露」）；④ 签名和模板审核通过后，把 `SMS_PROVIDER`（`aliyun` 或 `tencent`）和对应的 `ALIYUN_SMS_*` / `TENCENT_SMS_*` 填进 env（密钥用只给短信发送权限的子账号）。没填之前短信登录返回未配置，邮箱登录不受影响。

- 账号邮件（邮箱验证 / 找回密码，Resend）：开通顺序：① resend.com 注册；② Domains 里添加自有域名，按提示在 DNS 里加 DKIM/SPF（及可选 DMARC）记录，等验证通过；③ API Keys 里建一个只给发送权限的 key；④ 填 `MAIL_PROVIDER=resend`、`RESEND_API_KEY`、`MAIL_FROM`（已验证域名下的发件人，如 `澄见 <no-reply@你的域名>`），可选 `MAIL_REPLY_TO`。没有自有域名时只能用 Resend 测试发件地址 `onboarding@resend.dev`，且只能发到 Resend 账号本人的邮箱，不能给真实用户发信。API key 只填 Render env / 本地 `.env`，不要发聊天、不要提交仓库。没填之前验证/找回明确返回未开通，注册/登录/付费不受影响。本地联调可用 `MAIL_PROVIDER=dev MAIL_DEV_ENABLED=1 npm start`，链接打印在服务端控制台（生产环境拒绝）。官方文档：https://resend.com/docs/api-reference/emails/send-email 。
