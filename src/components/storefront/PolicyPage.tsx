import React from "react";
import { StorefrontShell } from "@/components/storefront/StorefrontShell";

export function PolicyPage({
  eyebrow,
  title,
  sections,
}: {
  eyebrow: string;
  title: string;
  sections: Array<{ heading: string; body: string }>;
}) {
  return (
    <StorefrontShell>
      <section className="border-b border-[#C69A50]/35 bg-[#350B0D] py-14 text-center text-[#F8F2E9]">
        <div className="mx-auto max-w-3xl px-4">
          <p className="text-xs font-semibold uppercase tracking-[0.26em] text-[#C69A50]">{eyebrow}</p>
          <h1 className="mt-2 font-heritage text-4xl font-bold text-[#E6C58B] sm:text-5xl">{title}</h1>
        </div>
      </section>

      <section className="mx-auto max-w-4xl space-y-6 px-4 py-12">
        {sections.map((sec) => (
          <div key={sec.heading} className="rounded-2xl border border-[#C69A50]/30 bg-white p-6 luxury-shadow">
            <h2 className="font-heritage text-2xl font-bold text-[#350B0D]">{sec.heading}</h2>
            <p className="mt-2 text-sm leading-relaxed text-[#2B1916]/85">{sec.body}</p>
          </div>
        ))}
      </section>
    </StorefrontShell>
  );
}
