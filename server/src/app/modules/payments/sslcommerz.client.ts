import { envVars } from "../../config/env";

const SANDBOX_BASE_URL = "https://sandbox.sslcommerz.com";
const LIVE_BASE_URL = "https://securepay.sslcommerz.com";

export interface SslCommerzInitResponse {
  status?: string;
  failedreason?: string;
  sessionkey?: string;
  GatewayPageURL?: string;
}

export interface SslCommerzValidationResponse {
  status?: string;
  tran_id?: string;
  val_id?: string;
  amount?: string | number;
  store_amount?: string | number;
  currency?: string;
  bank_tran_id?: string;
  card_type?: string;
  value_a?: string;
}

export function getSslCommerzConfig() {
  const storeId =
    process.env.SSLCOMMERZ_STORE_ID?.trim() || envVars.SSLCOMMERZ_STORE_ID;
  const storePasswd =
    process.env.SSLCOMMERZ_STORE_PASSWD?.trim() ||
    envVars.SSLCOMMERZ_STORE_PASSWD;
  const isLive =
    (process.env.SSLCOMMERZ_IS_LIVE?.trim() ||
      envVars.SSLCOMMERZ_IS_LIVE ||
      "false") === "true";

  return {
    storeId,
    storePasswd,
    isLive,
    baseUrl: isLive ? LIVE_BASE_URL : SANDBOX_BASE_URL,
  };
}

export function isSslCommerzConfigured(): boolean {
  const { storeId, storePasswd } = getSslCommerzConfig();
  return Boolean(storeId && storePasswd);
}

export async function initiateSslCommerzSession(params: {
  tranId: string;
  amount: number;
  currency: string;
  companyId: string;
  companyName: string;
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  customerLocation?: string;
  successUrl: string;
  failUrl: string;
  cancelUrl: string;
  ipnUrl: string;
}): Promise<SslCommerzInitResponse> {
  const { storeId, storePasswd, baseUrl } = getSslCommerzConfig();
  if (!storeId || !storePasswd) {
    throw new Error("SSLCommerz credentials are not configured.");
  }

  const form = new URLSearchParams();
  form.set("store_id", storeId);
  form.set("store_passwd", storePasswd);
  form.set("total_amount", params.amount.toFixed(2));
  form.set("currency", params.currency);
  form.set("tran_id", params.tranId);
  form.set("success_url", params.successUrl);
  form.set("fail_url", params.failUrl);
  form.set("cancel_url", params.cancelUrl);
  form.set("ipn_url", params.ipnUrl);

  form.set("shipping_method", "NO");
  form.set("num_of_item", "1");
  form.set("product_name", `HireFlow Pro Plan (${params.companyName})`);
  form.set("product_category", "Subscription");
  form.set("product_profile", "non-physical-goods");

  form.set("cus_name", params.customerName || "Employer");
  form.set("cus_email", params.customerEmail);
  form.set("cus_add1", params.customerLocation || "Dhaka");
  form.set("cus_city", "Dhaka");
  form.set("cus_postcode", "1200");
  form.set("cus_country", "Bangladesh");
  form.set("cus_phone", params.customerPhone || "01700000000");

  form.set("value_a", params.companyId);

  const response = await fetch(`${baseUrl}/gwprocess/v4/api.php`, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: form.toString(),
  });

  if (!response.ok) {
    throw new Error(`SSLCommerz init failed with status ${response.status}.`);
  }

  return (await response.json()) as SslCommerzInitResponse;
}

export async function validateSslCommerzPayment(
  valId: string
): Promise<SslCommerzValidationResponse> {
  const { storeId, storePasswd, baseUrl } = getSslCommerzConfig();
  if (!storeId || !storePasswd) {
    throw new Error("SSLCommerz credentials are not configured.");
  }

  const query = new URLSearchParams({
    val_id: valId,
    store_id: storeId,
    store_passwd: storePasswd,
    format: "json",
    v: "1",
  });

  const response = await fetch(
    `${baseUrl}/validator/api/validationserverAPI.php?${query.toString()}`,
    { method: "GET" }
  );

  if (!response.ok) {
    throw new Error(
      `SSLCommerz validation failed with status ${response.status}.`
    );
  }

  return (await response.json()) as SslCommerzValidationResponse;
}
