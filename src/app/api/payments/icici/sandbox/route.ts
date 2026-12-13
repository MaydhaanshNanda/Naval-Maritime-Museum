import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const bookingCode = searchParams.get("bookingCode") || "";
  const amount = searchParams.get("amount") || "0";

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>ICICI EasyPay Local Sandbox</title>
  <style>
    body { font-family: system-ui, sans-serif; background: #0B132B; color: #F8FAFC; display: grid; place-items: center; min-height: 100vh; margin: 0; }
    .card { background: #1C2541; border: 1px solid #3A506B; border-radius: 12px; padding: 32px; max-width: 420px; width: 100%; }
    h1 { font-size: 18px; margin: 0 0 8px; color: #F4D6B0; }
    p { font-size: 14px; color: #CBD5E1; margin: 6px 0; }
    .actions { display: flex; gap: 12px; margin-top: 24px; }
    button { flex: 1; padding: 12px; border-radius: 8px; border: 0; font-weight: 600; cursor: pointer; }
    .pay { background: #D97706; color: #0B132B; }
    .fail { background: #3A506B; color: #F8FAFC; }
  </style>
</head>
<body>
  <div class="card">
    <h1>ICICI EasyPay Local Sandbox</h1>
    <p>Booking Code: <strong>${bookingCode}</strong></p>
    <p>Amount: <strong>INR ${amount}</strong></p>
    <p>ICICI credentials are not configured, so this local sandbox simulates the payment gateway.</p>
    <form method="POST" action="/api/payments/icici/callback" class="actions">
      <input type="hidden" name="ReferenceNo" value="${bookingCode}" />
      <input type="hidden" name="Transaction Amount" value="${amount}" />
      <input type="hidden" name="Unique Ref Number" value="SANDBOX-${Date.now()}" />
      <button class="pay" type="submit" name="Response Code" value="E000">Simulate Paid</button>
      <button class="fail" type="submit" name="Response Code" value="FAILED">Simulate Failed</button>
    </form>
  </div>
</body>
</html>`;

  return new NextResponse(html, { headers: { "Content-Type": "text/html; charset=utf-8" } });
}
