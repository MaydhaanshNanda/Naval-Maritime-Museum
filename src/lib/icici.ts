import crypto from "node:crypto";

export interface CheckoutPayload {
  method: "GET" | "POST";
  actionUrl: string;
  fields?: Record<string, string>;
}

function encryptAes128Ecb(plainText: string, key: string): string {
  const keyBuf = Buffer.from(key.slice(0, 16).padEnd(16, "0"), "utf8");
  const cipher = crypto.createCipheriv("aes-128-ecb", keyBuf, null);
  cipher.setAutoPadding(true);
  return Buffer.concat([cipher.update(plainText, "utf8"), cipher.final()]).toString("base64");
}

export function isIciciConfigured(): boolean {
  return Boolean(process.env.ICICI_MERCHANT_ID && process.env.ICICI_AES_KEY && process.env.ICICI_GATEWAY_URL);
}

export function buildIciciCheckoutPayload(params: {
  bookingCode: string;
  accessToken: string;
  totalAmountInr: number;
  visitorName: string;
  visitorEmail: string;
  visitorPhone: string;
}): CheckoutPayload {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

  if (!isIciciConfigured()) {
    // Clean local sandbox fallback when ICICI credentials are unset
    return {
      method: "GET",
      actionUrl: `${siteUrl}/api/payments/icici/sandbox?bookingCode=${encodeURIComponent(
        params.bookingCode
      )}&accessToken=${encodeURIComponent(params.accessToken)}&amount=${params.totalAmountInr}`,
    };
  }

  const merchantId = process.env.ICICI_MERCHANT_ID!;
  const subMerchantId = process.env.ICICI_SUB_MERCHANT_ID || merchantId;
  const aesKey = process.env.ICICI_AES_KEY!;
  const gatewayUrl = process.env.ICICI_GATEWAY_URL!;
  const returnUrl = process.env.ICICI_RETURN_URL || `${siteUrl}/api/payments/icici/callback`;

  const mandatoryFields = `${params.bookingCode}|${subMerchantId}|${params.totalAmountInr}`;
  const optionalFields = `${params.visitorName}|${params.visitorEmail}|${params.visitorPhone}`;

  const url = new URL(gatewayUrl);
  url.searchParams.set("merchantid", merchantId);
  url.searchParams.set("mandatory fields", encryptAes128Ecb(mandatoryFields, aesKey));
  url.searchParams.set("optional fields", encryptAes128Ecb(optionalFields, aesKey));
  url.searchParams.set("returnurl", encryptAes128Ecb(returnUrl, aesKey));
  url.searchParams.set("Reference No", encryptAes128Ecb(params.bookingCode, aesKey));
  url.searchParams.set("submerchantid", encryptAes128Ecb(subMerchantId, aesKey));
  url.searchParams.set("transaction amount", encryptAes128Ecb(String(params.totalAmountInr), aesKey));
  url.searchParams.set("paymode", encryptAes128Ecb("9", aesKey));

  return {
    method: "GET",
    actionUrl: url.toString(),
  };
}

export async function verifyIciciTransactionStatus(bookingCode: string): Promise<{
  verified: boolean;
  status: "PAID" | "PENDING" | "FAILED";
  txnRef?: string;
  amountInr?: number;
}> {
  const verifyUrl = process.env.ICICI_STATUS_VERIFY_URL;
  const merchantId = process.env.ICICI_MERCHANT_ID;
  if (!verifyUrl || !merchantId || !isIciciConfigured()) {
    return { verified: false, status: "PENDING" };
  }

  try {
    const url = new URL(verifyUrl);
    url.searchParams.set("ezpaytranid", "");
    url.searchParams.set("amount", "");
    url.searchParams.set("paymentmode", "");
    url.searchParams.set("merchantid", merchantId);
    url.searchParams.set("pgreferenceno", bookingCode);

    const res = await fetch(url.toString(), { method: "GET", cache: "no-store" });
    if (!res.ok) return { verified: false, status: "PENDING" };
    const text = await res.text();
    const params = new URLSearchParams(text);
    const status = params.get("status");
    const txnRef = params.get("ezpaytranid") || undefined;
    const amt = Number(params.get("amount") || 0);

    if (status === "RIP" || status === "SIP" || status === "Success") {
      return { verified: true, status: "PAID", txnRef, amountInr: amt };
    }
    if (status === "Failed" || status === "Cancelled") {
      return { verified: true, status: "FAILED", txnRef };
    }
    return { verified: false, status: "PENDING" };
  } catch {
    return { verified: false, status: "PENDING" };
  }
}
