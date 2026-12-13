"use client";

import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

const POSITIONS = [
  "Museum Guide",
  "Administrative Staff",
  "Security Personnel",
  "Archivist",
  "Technical Support",
];

export default function CareersPage() {
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitting(true);
    setStatusMsg(null);
    const formData = new FormData(e.currentTarget);

    try {
      const res = await fetch("/api/careers/apply", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setStatusMsg(data.error?.message || "Application failed.");
      } else {
        setStatusMsg("Application submitted successfully.");
        e.currentTarget.reset();
      }
    } catch {
      setStatusMsg("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <p className="text-xs font-medium uppercase tracking-wider text-[var(--accent-cream)]">
        Join Our Team
      </p>
      <h1 className="mt-1 font-display text-3xl font-medium text-[var(--text-primary)]">Careers</h1>

      <Card className="mt-8">
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input name="fullName" placeholder="Full Name" required />
          <div className="grid gap-4 sm:grid-cols-2">
            <Input name="email" type="email" placeholder="Email Address" required />
            <Input name="phone" type="tel" placeholder="Phone Number" required />
          </div>
          <select
            name="position"
            required
            className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 text-sm text-[var(--text-primary)]"
          >
            <option value="">Select Position</option>
            {POSITIONS.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
          <div>
            <label htmlFor="resume" className="mb-1.5 block text-xs text-[var(--text-muted)]">
              Upload Resume (PDF, DOC, or DOCX — max 3 MB)
            </label>
            <Input id="resume" name="resume" type="file" accept=".pdf,.doc,.docx" required />
          </div>
          <textarea
            name="message"
            rows={3}
            placeholder="Cover note (optional)"
            className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-3 text-sm text-[var(--text-primary)]"
          />
          <Button type="submit" disabled={submitting}>
            {submitting ? "Submitting..." : "Submit Application"}
          </Button>
          {statusMsg && <p className="text-sm text-[var(--accent-cyan)]">{statusMsg}</p>}
        </form>
      </Card>
    </div>
  );
}
