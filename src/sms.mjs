import { createHash, createHmac, randomBytes } from "node:crypto";

/**
 * 短信发送抽象层。只负责把验证码发出去，验证码的生成、限流、校验在 auth.mjs。
 *
 * provider 由 SMS_PROVIDER 选择：aliyun（阿里云短信）/ tencent（腾讯云短信）/ dev。
 * 没选但某一家的 env 配齐时自动用那家。都没配时 configured=false，调用方明确
 * 返回 503，绝不假装发送成功。
 *
 * dev 固定码：SMS_PROVIDER=dev 且 SMS_DEV_CODE_ENABLED=1 且 SMS_DEV_CODE 是
 * 6 位数字时，验证码固定为该值且不真发短信。生产环境（NODE_ENV=production
 * 或 Render 上）一律拒绝，哪怕 env 填了也当未配置处理。
 *
 * 签名实现按官方文档手写（不引 SDK）：
 * - 阿里云 SendSms，ACS3-HMAC-SHA256 V3 签名：
 *   https://api.aliyun.com/document/Dysmsapi/2017-05-25/SendSms
 * - 腾讯云 SendSms，TC3-HMAC-SHA256 签名：
 *   https://cloud.tencent.com/document/product/382/43196
 */

function clean(value) {
  return String(value || "").trim();
}

export function isProductionEnv(env = process.env) {
  return clean(env.NODE_ENV).toLowerCase() === "production" || clean(env.RENDER) === "true";
}

function aliyunConfig(env) {
  return {
    accessKeyId: clean(env.ALIYUN_SMS_ACCESS_KEY_ID),
    accessKeySecret: clean(env.ALIYUN_SMS_ACCESS_KEY_SECRET),
    signName: clean(env.ALIYUN_SMS_SIGN_NAME),
    templateCode: clean(env.ALIYUN_SMS_TEMPLATE_CODE),
    endpoint: clean(env.ALIYUN_SMS_ENDPOINT) || "dysmsapi.aliyuncs.com",
  };
}

function tencentConfig(env) {
  return {
    secretId: clean(env.TENCENT_SMS_SECRET_ID),
    secretKey: clean(env.TENCENT_SMS_SECRET_KEY),
    sdkAppId: clean(env.TENCENT_SMS_SDK_APP_ID),
    signName: clean(env.TENCENT_SMS_SIGN_NAME),
    templateId: clean(env.TENCENT_SMS_TEMPLATE_ID),
    region: clean(env.TENCENT_SMS_REGION) || "ap-guangzhou",
    endpoint: clean(env.TENCENT_SMS_ENDPOINT) || "sms.tencentcloudapi.com",
  };
}

function devConfig(env) {
  return {
    enabled: clean(env.SMS_DEV_CODE_ENABLED) === "1",
    code: clean(env.SMS_DEV_CODE),
  };
}

export function smsStatus(env = process.env) {
  const wanted = clean(env.SMS_PROVIDER).toLowerCase();
  const aliyun = aliyunConfig(env);
  const tencent = tencentConfig(env);
  const dev = devConfig(env);
  const aliyunReady = Boolean(aliyun.accessKeyId && aliyun.accessKeySecret && aliyun.signName && aliyun.templateCode);
  const tencentReady = Boolean(tencent.secretId && tencent.secretKey && tencent.sdkAppId && tencent.signName && tencent.templateId);
  const devWanted = wanted === "dev" || (!wanted && dev.enabled && dev.code);
  if (devWanted) {
    if (isProductionEnv(env)) return { provider: "dev", configured: false, dev: false, error: "sms-dev-code-forbidden" };
    if (dev.enabled && /^\d{6}$/.test(dev.code)) return { provider: "dev", configured: true, dev: true, devCode: dev.code };
    return { provider: "dev", configured: false, dev: false, error: "sms-not-configured" };
  }
  if (wanted === "aliyun" || (!wanted && aliyunReady)) {
    return { provider: "aliyun", configured: aliyunReady, dev: false };
  }
  if (wanted === "tencent" || (!wanted && tencentReady)) {
    return { provider: "tencent", configured: tencentReady, dev: false };
  }
  return { provider: wanted || "", configured: false, dev: false, error: "sms-not-configured" };
}

function sha256Hex(text) {
  return createHash("sha256").update(text).digest("hex");
}

function hmacHex(key, text) {
  return createHmac("sha256", key).update(text).digest("hex");
}

// 阿里云 V3 签名的 percent-encode：RFC 3986，空格 %20、* %2A、~ 不编码。
function percentEncode(value) {
  return encodeURIComponent(String(value)).replace(/\+/g, "%20").replace(/\*/g, "%2A").replace(/%7E/g, "~");
}

export function buildAliyunSmsRequest(env, { phone, code, now = new Date(), nonce = randomBytes(16).toString("hex") } = {}) {
  const cfg = aliyunConfig(env);
  const query = {
    PhoneNumbers: phone,
    SignName: cfg.signName,
    TemplateCode: cfg.templateCode,
    TemplateParam: JSON.stringify({ code }),
  };
  const canonicalQuery = Object.keys(query).sort()
    .map((key) => `${percentEncode(key)}=${percentEncode(query[key])}`)
    .join("&");
  const payloadHash = sha256Hex("");
  const headers = {
    host: cfg.endpoint,
    "x-acs-action": "SendSms",
    "x-acs-content-sha256": payloadHash,
    "x-acs-date": now.toISOString().replace(/\.\d{3}Z$/, "Z"),
    "x-acs-signature-nonce": nonce,
    "x-acs-version": "2017-05-25",
  };
  const signedHeaders = Object.keys(headers).sort().join(";");
  const canonicalHeaders = Object.keys(headers).sort().map((key) => `${key}:${headers[key]}\n`).join("");
  const canonicalRequest = ["POST", "/", canonicalQuery, canonicalHeaders, signedHeaders, payloadHash].join("\n");
  const stringToSign = `ACS3-HMAC-SHA256\n${sha256Hex(canonicalRequest)}`;
  const signature = hmacHex(cfg.accessKeySecret, stringToSign);
  return {
    url: `https://${cfg.endpoint}/?${canonicalQuery}`,
    method: "POST",
    headers: {
      ...headers,
      Authorization: `ACS3-HMAC-SHA256 Credential=${cfg.accessKeyId},SignedHeaders=${signedHeaders},Signature=${signature}`,
    },
    body: "",
  };
}

export function buildTencentSmsRequest(env, { phone, code, now = new Date() } = {}) {
  const cfg = tencentConfig(env);
  const timestamp = Math.floor(now.getTime() / 1000);
  const date = new Date(timestamp * 1000).toISOString().slice(0, 10);
  const payload = JSON.stringify({
    PhoneNumberSet: [`+86${phone}`],
    SmsSdkAppId: cfg.sdkAppId,
    SignName: cfg.signName,
    TemplateId: cfg.templateId,
    TemplateParamSet: [code],
  });
  const canonicalHeaders = `content-type:application/json; charset=utf-8\nhost:${cfg.endpoint}\n`;
  const signedHeaders = "content-type;host";
  const canonicalRequest = ["POST", "/", "", canonicalHeaders, signedHeaders, sha256Hex(payload)].join("\n");
  const credentialScope = `${date}/sms/tc3_request`;
  const stringToSign = ["TC3-HMAC-SHA256", timestamp, credentialScope, sha256Hex(canonicalRequest)].join("\n");
  const secretDate = createHmac("sha256", `TC3${cfg.secretKey}`).update(date).digest();
  const secretService = createHmac("sha256", secretDate).update("sms").digest();
  const secretSigning = createHmac("sha256", secretService).update("tc3_request").digest();
  const signature = createHmac("sha256", secretSigning).update(stringToSign).digest("hex");
  return {
    url: `https://${cfg.endpoint}/`,
    method: "POST",
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      Host: cfg.endpoint,
      "X-TC-Action": "SendSms",
      "X-TC-Version": "2021-01-11",
      "X-TC-Timestamp": String(timestamp),
      "X-TC-Region": cfg.region,
      Authorization: `TC3-HMAC-SHA256 Credential=${cfg.secretId}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`,
    },
    body: payload,
  };
}

export function createSmsSender({ env = process.env, fetchImpl = fetch } = {}) {
  const status = smsStatus(env);
  return {
    ...status,
    async sendCode(phone, code) {
      if (!status.configured) {
        return { ok: false, status: 503, error: status.error || "sms-not-configured", provider: status.provider };
      }
      if (status.provider === "dev") return { ok: true, provider: "dev", dev: true };
      const request = status.provider === "aliyun"
        ? buildAliyunSmsRequest(env, { phone, code })
        : buildTencentSmsRequest(env, { phone, code });
      let response;
      try {
        response = await fetchImpl(request.url, { method: request.method, headers: request.headers, body: request.body });
      } catch {
        return { ok: false, status: 502, error: "sms-provider-unreachable", provider: status.provider };
      }
      const data = await response.json().catch(() => null);
      if (status.provider === "aliyun") {
        if (response.ok && data?.Code === "OK") return { ok: true, provider: "aliyun", requestId: data.RequestId || "" };
        return { ok: false, status: 502, error: "sms-provider-error", provider: "aliyun", providerCode: data?.Code || "" };
      }
      const first = data?.Response?.SendStatusSet?.[0];
      if (response.ok && first?.Code === "Ok") return { ok: true, provider: "tencent", requestId: data.Response.RequestId || "" };
      return {
        ok: false,
        status: 502,
        error: "sms-provider-error",
        provider: "tencent",
        providerCode: first?.Code || data?.Response?.Error?.Code || "",
      };
    },
  };
}
