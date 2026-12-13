"use client";

import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Mail, MapPin, Phone } from "lucide-react";

export default function ContactPage() {
  const [inquiryType, setInquiryType] = useState<"GENERAL" | "SCHOOL_GROUP">("GENERAL");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [institutionName, setInstitutionName] = useState("");
  const [groupSize, setGroupSize] = useState("");
  const [preferredDate, setPreferredDate] = useState("");
  const [message, setMessage] = useState("");
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setStatusMsg(null);

    try {
      const res = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          inquiryType,
          name,
          email,
          phone,
          institutionName: inquiryType === "SCHOOL_GROUP" ? institutionName : undefined,
          groupSize: inquiryType === "SCHOOL_GROUP" ? Number(groupSize) : undefined,
          preferredDate: inquiryType === "SCHOOL_GROUP" ? preferredDate : undefined,
          message,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatusMsg(data.error?.message || "Could not submit inquiry.");
      } else {
        setStatusMsg("Inquiry submitted. Our team will respond shortly.");
        setMessage("");
      }
    } catch {
      setStatusMsg("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:px-8">
      <div className="space-y-6 lg:col-span-5">
        <p className="text-xs font-medium uppercase tracking-wider text-[var(--accent-cream)]">
          Visitor Support
        </p>
        <h1 className="font-display text-3xl font-medium text-[var(--text-primary)]">Contact Us</h1>
        <Card className="space-y-4 text-sm text-[var(--text-muted)]">
          <p className="flex items-start gap-2.5">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-cyan)]" strokeWidth={1.5} />
            <span>K.J. Herschel Road, Veli, Fort Kochi, Kerala 682001</span>
          </p>
          <p className="flex items-center gap-2.5">
            <Phone className="h-4 w-4 shrink-0 text-[var(--accent-cyan)]" strokeWidth={1.5} />
            <a href="tel:+919074102135" className="hover:text-[var(--accent-cyan)]">+91 9074102135</a>
          </p>
          <p className="flex items-center gap-2.5">
            <Mail className="h-4 w-4 shrink-0 text-[var(--accent-cyan)]" strokeWidth={1.5} />
            <a href="mailto:indiannavymuseum@gmail.com" className="hover:text-[var(--accent-cyan)]">indiannavymuseum@gmail.com</a>
          </p>
        </Card>
      </div>

      <div className="lg:col-span-7">
        <Card>
          <h2 className="font-display text-xl font-medium text-[var(--text-primary)]">
            Send an Inquiry or Plan a School / Group Visit
          </h2>
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setInquiryType("GENERAL")}
                className={`rounded-lg border px-4 py-2 text-xs font-medium ${
                  inquiryType === "GENERAL"
                    ? "border-[var(--accent-cyan)] bg-[var(--accent-cyan)]/15 text-[var(--accent-cyan)]"
                    : "border-[var(--border-subtle)] text-[var(--text-muted)]"
                }`}
              >
                General Inquiry
              </button>
              <button
                type="button"
                onClick={() => setInquiryType("SCHOOL_GROUP")}
                className={`rounded-lg border px-4 py-2 text-xs font-medium ${
                  inquiryType === "SCHOOL_GROUP"
                    ? "border-[var(--accent-cyan)] bg-[var(--accent-cyan)]/15 text-[var(--accent-cyan)]"
                    : "border-[var(--border-subtle)] text-[var(--text-muted)]"
                }`}
              >
                School / Group Visit
              </button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Input placeholder="Your Name" value={name} onChange={(e) => setName(e.target.value)} required />
              <Input type="email" placeholder="Email Address" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
            <Input type="tel" placeholder="Phone Number" value={phone} onChange={(e) => setPhone(e.target.value)} required />

            {inquiryType === "SCHOOL_GROUP" && (
              <div className="grid gap-4 sm:grid-cols-3">
                <Input placeholder="Institution Name" value={institutionName} onChange={(e) => setInstitutionName(e.target.value)} required />
                <Input type="number" min={1} max={500} placeholder="Group Size" value={groupSize} onChange={(e) => setGroupSize(e.target.value)} required />
                <Input type="date" value={preferredDate} onChange={(e) => setPreferredDate(e.target.value)} required />
              </div>
            )}

            <textarea
              rows={4}
              placeholder="Your message..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              required
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]/60"
            />
            <Button type="submit" disabled={submitting}>
              {submitting ? "Submitting..." : "Submit Inquiry"}
            </Button>
            {statusMsg && <p className="text-sm text-[var(--accent-cyan)]">{statusMsg}</p>}
          </form>
        </Card>
      </div>
    </div>
  );
}
