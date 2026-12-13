import type { Metadata } from "next";

export const metadata: Metadata = { title: "Return, Refund & Cancellation Policy" };

export default function RefundPolicyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <h1 className="font-display text-3xl font-medium text-[var(--text-primary)]">
        Return, Refund &amp; Cancellation Policy
      </h1>
      <div className="mt-6 space-y-4 text-sm leading-relaxed text-[var(--text-muted)]">
        <p>
          Confirmed museum entry tickets are non-transferable and generally non-refundable once issued.
        </p>
        <p>
          In the event of a duplicate payment debit or an unexpected museum closure on your booked date, please email your booking code and ICICI transaction reference to{" "}
          <a href="mailto:indiannavymuseum@gmail.com" className="text-[var(--accent-cyan)] underline">
            indiannavymuseum@gmail.com
          </a>{" "}
          or call +91 9074102135 for verification and refund processing.
        </p>
      </div>
    </div>
  );
}
