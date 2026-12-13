"use client";

import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export default function RecoverBookingPage() {
  const [bookingCode, setBookingCode] = useState("");
  const [contact, setContact] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMessage(null);
    try {
      const res = await fetch("/api/bookings/recover", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookingCode, contact }),
      });
      const data = await res.json();
      setMessage(data.message || data.error?.message || "Request processed.");
    } catch {
      setMessage("Unable to process request. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-16 sm:px-6">
      <Card>
        <h1 className="font-display text-2xl font-medium text-[var(--text-primary)]">
          Find or Resend Ticket
        </h1>
        <p className="mt-2 text-sm text-[var(--text-muted)]">
          Enter your booking code and registered email or phone number to resend your QR pass and PDF receipt.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="bookingCode" className="mb-1.5 block text-xs font-medium text-[var(--text-muted)]">
              Booking Code
            </label>
            <Input
              id="bookingCode"
              placeholder="INMM-20261211-XXXXXX"
              value={bookingCode}
              onChange={(e) => setBookingCode(e.target.value)}
              required
            />
          </div>
          <div>
            <label htmlFor="contact" className="mb-1.5 block text-xs font-medium text-[var(--text-muted)]">
              Registered Email or Phone
            </label>
            <Input
              id="contact"
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              required
            />
          </div>
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? "Sending..." : "Resend Ticket"}
          </Button>
          {message && <p className="text-sm text-[var(--accent-cyan)]">{message}</p>}
        </form>
      </Card>
    </div>
  );
}
