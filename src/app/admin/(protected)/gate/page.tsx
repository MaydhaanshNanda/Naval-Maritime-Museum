"use client";

import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

interface Tier {
  id: string;
  code: string;
  label: string;
  priceInr: number;
}

export default function AdminGatePage() {
  const [query, setQuery] = useState("");
  const [scanResult, setScanResult] = useState<string | null>(null);
  const [tiers, setTiers] = useState<Tier[]>([]);
  const [walkInQty, setWalkInQty] = useState<Record<string, number>>({});
  const [paymentMethod, setPaymentMethod] = useState<"CASH" | "GATE_UPI">("CASH");
  const [walkInStatus, setWalkInStatus] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/public/bootstrap")
      .then((r) => r.json())
      .then((d: { tiers?: Tier[] }) => setTiers(d.tiers ?? []))
      .catch(() => {});
  }, []);

  async function handleCheckIn(e: React.FormEvent) {
    e.preventDefault();
    setScanResult(null);
    const trimmed = query.trim();
    const payload = trimmed.length === 64 ? { qr_token: trimmed } : { booking_code: trimmed };
    const res = await fetch("/api/admin/gate/checkin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (res.ok) {
      setScanResult(`CHECKED IN: ${data.bookingCode} (${data.visitorName})`);
      setQuery("");
    } else {
      setScanResult(`DENIED: ${data.error?.message || "Invalid ticket"}`);
    }
  }

  async function handleWalkIn(e: React.FormEvent) {
    e.preventDefault();
    setWalkInStatus(null);
    const items = tiers
      .filter((t) => (walkInQty[t.id] ?? 0) > 0)
      .map((t) => ({ tierId: t.id, quantity: walkInQty[t.id] }));

    if (items.length === 0) {
      setWalkInStatus("Select at least 1 ticket.");
      return;
    }

    const res = await fetch("/api/admin/gate/walkin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ paymentMethod, items }),
    });
    const data = await res.json();
    if (res.ok) {
      setWalkInStatus(`Logged Walk-In ${data.bookingCode} — ₹${data.totalAmountInr}`);
      setWalkInQty({});
    } else {
      setWalkInStatus(data.error?.message || "Failed to log walk-in.");
    }
  }

  return (
    <div className="space-y-8">
      <h1 className="font-display text-2xl font-medium text-[var(--text-primary)]">
        Fort Kochi Gate Operations
      </h1>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="space-y-4">
          <h2 className="font-display text-lg font-medium text-[var(--text-primary)]">
            Online Pass Check-In
          </h2>
          <form onSubmit={handleCheckIn} className="flex gap-2">
            <Input
              placeholder="Scan QR token or enter Booking Code"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              required
            />
            <Button type="submit">Verify &amp; Check In</Button>
          </form>
          {scanResult && <p className="text-sm font-medium text-[var(--accent-cyan)]">{scanResult}</p>}
        </Card>

        <Card className="space-y-4">
          <h2 className="font-display text-lg font-medium text-[var(--text-primary)]">
            Log Walk-In Counter Sale
          </h2>
          <form onSubmit={handleWalkIn} className="space-y-3">
            {tiers.map((t) => (
              <div key={t.id} className="flex items-center justify-between text-sm">
                <span>{t.label} (₹{t.priceInr})</span>
                <Input
                  type="number"
                  min={0}
                  max={50}
                  value={walkInQty[t.id] ?? 0}
                  onChange={(e) =>
                    setWalkInQty((p) => ({ ...p, [t.id]: Number.parseInt(e.target.value || "0", 10) || 0 }))
                  }
                  className="w-20 text-center"
                />
              </div>
            ))}
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPaymentMethod("CASH")}
                className={`rounded-lg border px-3 py-1.5 text-xs ${
                  paymentMethod === "CASH" ? "border-[var(--accent-cyan)] text-[var(--accent-cyan)]" : "border-[var(--border-subtle)] text-[var(--text-muted)]"
                }`}
              >
                Cash
              </button>
              <button
                type="button"
                onClick={() => setPaymentMethod("GATE_UPI")}
                className={`rounded-lg border px-3 py-1.5 text-xs ${
                  paymentMethod === "GATE_UPI" ? "border-[var(--accent-cyan)] text-[var(--accent-cyan)]" : "border-[var(--border-subtle)] text-[var(--text-muted)]"
                }`}
              >
                Gate UPI
              </button>
            </div>
            <Button type="submit" className="w-full">Log Walk-In Sale</Button>
            {walkInStatus && <p className="text-sm text-[var(--accent-cream)]">{walkInStatus}</p>}
          </form>
        </Card>
      </div>
    </div>
  );
}
