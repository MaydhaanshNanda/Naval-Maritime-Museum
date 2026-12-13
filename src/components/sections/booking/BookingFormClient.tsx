"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export interface TierOption {
  id: string;
  code: string;
  label: string;
  priceInr: number;
  description: string | null;
}

interface SlotOption {
  code: string;
  startTime: string;
  endTime: string;
  remainingCapacity: number;
  isAvailable: boolean;
  reason: string | null;
}

export function BookingFormClient({
  tiers,
  todayIst,
}: {
  tiers: TierOption[];
  todayIst: string;
}) {
  const [visitDate, setVisitDate] = useState(todayIst);
  const [slots, setSlots] = useState<SlotOption[]>([]);
  const [closedReason, setClosedReason] = useState<string | null>(null);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [timeSlot, setTimeSlot] = useState("");
  const [quantities, setQuantities] = useState<Record<string, number>>(() =>
    Object.fromEntries(tiers.map((t, idx) => [t.id, idx === 0 ? 1 : 0]))
  );
  const [visitorName, setVisitorName] = useState("");
  const [visitorEmail, setVisitorEmail] = useState("");
  const [visitorPhone, setVisitorPhone] = useState("");
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoadingSlots(true);
    setClosedReason(null);
    fetch(`/api/public/availability?date=${visitDate}`)
      .then((r) => r.json())
      .then((data: { isClosed?: boolean; reason?: string; slots?: SlotOption[] }) => {
        if (!active) return;
        if (data.isClosed) {
          setClosedReason(data.reason || "Museum is closed on this date.");
          setSlots([]);
          setTimeSlot("");
        } else {
          const list = data.slots ?? [];
          setSlots(list);
          const firstOpen = list.find((s) => s.isAvailable);
          setTimeSlot(firstOpen ? firstOpen.code : "");
        }
      })
      .catch(() => {
        if (active) setClosedReason("Unable to load slot availability.");
      })
      .finally(() => {
        if (active) setLoadingSlots(false);
      });
    return () => {
      active = false;
    };
  }, [visitDate]);

  const totalAmountInr = tiers.reduce((sum, t) => sum + t.priceInr * (quantities[t.id] ?? 0), 0);
  const totalQty = tiers.reduce((sum, t) => sum + (quantities[t.id] ?? 0), 0);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    if (!timeSlot) {
      setErrorMsg("Please select an available time slot.");
      return;
    }
    if (totalQty < 1) {
      setErrorMsg("Please select at least 1 ticket.");
      return;
    }
    if (!acceptedTerms) {
      setErrorMsg("Please accept the Visitor Guidelines, Terms, and Refund Policy.");
      return;
    }

    setSubmitting(true);
    try {
      const items = tiers
        .filter((t) => (quantities[t.id] ?? 0) > 0)
        .map((t) => ({ tierId: t.id, quantity: quantities[t.id] }));

      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          visitorName,
          visitorEmail,
          visitorPhone,
          visitDate,
          timeSlot,
          expectedTotalInr: totalAmountInr,
          items,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error?.message || "Unable to initiate booking.");
        setSubmitting(false);
        return;
      }

      if (data.checkout?.actionUrl) {
        window.location.assign(data.checkout.actionUrl);
      }
    } catch {
      setErrorMsg("Network error. Please try again.");
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <Card className="space-y-4">
        <h2 className="font-display text-lg font-medium text-[var(--text-primary)]">
          1. Select Visit Date &amp; Time Slot
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="visitDate" className="mb-1.5 block text-xs font-medium text-[var(--text-muted)]">
              Visit Date
            </label>
            <Input
              id="visitDate"
              type="date"
              min={todayIst}
              value={visitDate}
              onChange={(e) => setVisitDate(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[var(--text-muted)]">
              Time Slot
            </label>
            {loadingSlots ? (
              <p className="text-sm text-[var(--text-muted)]">Checking availability...</p>
            ) : closedReason ? (
              <p className="text-sm text-amber-400">{closedReason}</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {slots.map((s) => (
                  <button
                    key={s.code}
                    type="button"
                    disabled={!s.isAvailable}
                    onClick={() => setTimeSlot(s.code)}
                    className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                      timeSlot === s.code
                        ? "border-[var(--accent-cyan)] bg-[var(--accent-cyan)]/15 text-[var(--accent-cyan)]"
                        : "border-[var(--border-subtle)] text-[var(--text-muted)]"
                    } disabled:opacity-40`}
                  >
                    {s.code} ({s.remainingCapacity} left)
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </Card>

      <Card className="space-y-4">
        <h2 className="font-display text-lg font-medium text-[var(--text-primary)]">
          2. Select Tickets
        </h2>
        <div className="space-y-3">
          {tiers.map((tier) => (
            <div
              key={tier.id}
              className="flex items-center justify-between border-b border-[var(--border-subtle)]/40 pb-3 last:border-0 last:pb-0"
            >
              <div>
                <p className="text-sm font-medium text-[var(--text-primary)]">
                  {tier.label} — ₹{tier.priceInr}
                </p>
                {tier.description && (
                  <p className="text-xs text-[var(--text-muted)]">{tier.description}</p>
                )}
              </div>
              <Input
                type="number"
                min={0}
                max={20}
                aria-label={`${tier.label} quantity`}
                value={quantities[tier.id] ?? 0}
                onChange={(e) =>
                  setQuantities((prev) => ({
                    ...prev,
                    [tier.id]: Math.max(0, Math.min(20, Number.parseInt(e.target.value || "0", 10) || 0)),
                  }))
                }
                className="w-20 text-center"
              />
            </div>
          ))}
        </div>
      </Card>

      <Card className="space-y-4">
        <h2 className="font-display text-lg font-medium text-[var(--text-primary)]">
          3. Visitor Details
        </h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="visitorName" className="mb-1.5 block text-xs font-medium text-[var(--text-muted)]">
              Full Name
            </label>
            <Input
              id="visitorName"
              value={visitorName}
              onChange={(e) => setVisitorName(e.target.value)}
              required
            />
          </div>
          <div>
            <label htmlFor="visitorEmail" className="mb-1.5 block text-xs font-medium text-[var(--text-muted)]">
              Email Address
            </label>
            <Input
              id="visitorEmail"
              type="email"
              value={visitorEmail}
              onChange={(e) => setVisitorEmail(e.target.value)}
              required
            />
          </div>
          <div>
            <label htmlFor="visitorPhone" className="mb-1.5 block text-xs font-medium text-[var(--text-muted)]">
              Phone Number
            </label>
            <Input
              id="visitorPhone"
              type="tel"
              value={visitorPhone}
              onChange={(e) => setVisitorPhone(e.target.value)}
              required
            />
          </div>
        </div>

        <label className="flex items-start gap-2.5 pt-2 text-xs text-[var(--text-muted)]">
          <input
            type="checkbox"
            checked={acceptedTerms}
            onChange={(e) => setAcceptedTerms(e.target.checked)}
            className="mt-0.5"
          />
          <span>
            I agree to the Visitor Guidelines,{" "}
            <a href="/terms" target="_blank" className="text-[var(--accent-cyan)] underline">
              Terms &amp; Conditions
            </a>
            , and{" "}
            <a href="/refund-policy" target="_blank" className="text-[var(--accent-cyan)] underline">
              Refund Policy
            </a>
            .
          </span>
        </label>

        {errorMsg && <p className="text-sm text-red-400">{errorMsg}</p>}

        <div className="flex flex-col items-start justify-between gap-4 border-t border-[var(--border-subtle)]/40 pt-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs text-[var(--text-muted)]">Total Payable</p>
            <p className="font-display text-2xl font-medium text-[var(--accent-cream)]">
              ₹{totalAmountInr}
            </p>
          </div>
          <Button type="submit" size="lg" disabled={submitting || !timeSlot || totalQty < 1}>
            {submitting ? "Redirecting to ICICI EasyPay..." : "Proceed to Payment"}
          </Button>
        </div>
      </Card>
    </form>
  );
}
