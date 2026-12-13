import type { Metadata } from "next";

export const metadata: Metadata = { title: "Privacy Policy" };

export default function PrivacyPolicyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <h1 className="font-display text-3xl font-medium text-[var(--text-primary)]">Privacy Policy</h1>
      <div className="mt-6 space-y-4 text-sm leading-relaxed text-[var(--text-muted)]">
        <p>
          The Indian Naval Maritime Museum (Fort Kochi) collects visitor name, email address, and phone number solely to issue entry passes, process ticket payments via ICICI Bank EasyPay, and respond to visitor or school group inquiries.
        </p>
        <p>
          Payment card, UPI, and net-banking credentials are processed directly by ICICI Bank EasyPay and are never stored on museum servers.
        </p>
        <p>
          For privacy requests, contact <a href="mailto:indiannavymuseum@gmail.com" className="text-[var(--accent-cyan)] underline">indiannavymuseum@gmail.com</a>.
        </p>
      </div>
    </div>
  );
}
