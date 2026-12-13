"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  CalendarHeart,
  Check,
  IndianRupee,
  Palette,
  RotateCcw,
  Shirt,
  Sparkles,
  UserCheck,
} from "lucide-react";
import { ProductCard } from "@/components/storefront/ProductCard";
import type { StylistRecommendation } from "@/lib/stylist/matcher";

const OCCASIONS = ["Wedding", "Bridal", "Festive", "Traditional", "Gifting", "Reception"];
const BUDGETS = [
  { value: "under_15000", label: "Under ₹15,000" },
  { value: "15000_35000", label: "₹15,000 – ₹35,000" },
  { value: "35000_75000", label: "₹35,000 – ₹75,000" },
  { value: "above_75000", label: "₹75,000 & Above" },
  { value: "any", label: "All Budgets" },
] as const;
const COLORS = [
  "Crimson Red",
  "Deep Maroon",
  "Royal Gold",
  "Emerald Green",
  "Peacock Blue",
  "Ivory & Cream",
  "Mustard & Haldi",
  "Rose & Magenta",
];
const STYLES = [
  "Kanchipuram Pure Silk",
  "Pure Silk Kanjivaram",
  "Banarasi Pure Silk",
  "Soft Silk Designer",
  "Dharmavaram Pure Silk",
  "Mysore Silk",
  "Gadwal Silk",
  "Uppada Silk",
];
const RECIPIENTS = ["Myself", "Bride / Trousseau", "Mother", "Sister / Relative", "Special Gifting"];

const STEP_BADGES = [
  { num: 1, label: "OCCASION", icon: CalendarHeart },
  { num: 2, label: "BUDGET", icon: IndianRupee },
  { num: 3, label: "COLOURS", icon: Palette },
  { num: 4, label: "STYLE", icon: Shirt },
  { num: 5, label: "FOR WHOM?", icon: UserCheck },
];

export function AiStylistWidget({ embedded = false }: { embedded?: boolean }) {
  const [expanded, setExpanded] = useState(!embedded);
  const [step, setStep] = useState(1);
  const [occasion, setOccasion] = useState("Wedding");
  const [budgetRange, setBudgetRange] =
    useState<(typeof BUDGETS)[number]["value"]>("15000_35000");
  const [colors, setColors] = useState<string[]>(["Deep Maroon"]);
  const [style, setStyle] = useState("Kanchipuram Pure Silk");
  const [recipient, setRecipient] = useState("Myself");
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<StylistRecommendation[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  function toggleColor(c: string) {
    setColors((prev) => (prev.includes(c) ? prev.filter((x) => x !== c) : [...prev, c].slice(0, 3)));
  }

  async function handleGenerate() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/stylist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ occasion, budgetRange, colors, style, recipient }),
      });
      const data = (await res.json()) as {
        recommendations?: StylistRecommendation[];
        error?: string;
      };
      if (!res.ok) setError(data.error || "Unable to find matches right now.");
      else setResults(data.recommendations ?? []);
    } catch {
      setError("Network error while querying Sharan Silk catalog.");
    } finally {
      setLoading(false);
    }
  }

  function handleReset() {
    setStep(1);
    setResults(null);
    setError(null);
  }

  return (
    <section id="ai-stylist" className={embedded ? "mx-auto max-w-7xl px-4 py-10" : "py-10"}>
      {/* Blueprint Dark Maroon AI Silk Stylist Banner */}
      <div className={embedded ? "" : "mx-auto max-w-5xl px-4"}>
        <div className="relative overflow-hidden rounded-2xl border border-[#C69A50]/50 bg-gradient-to-r from-[#1A0405] via-[#2B0809] to-[#1A0405] px-4 py-6 text-[#F8F2E9] shadow-2xl sm:px-10 sm:py-7">
          <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
            {/* Circular AI Silk Stylist Emblem */}
            <div className="flex justify-center lg:col-span-2">
              <div className="flex h-24 w-24 flex-col items-center justify-center rounded-full border-2 border-[#C69A50]/70 bg-[#210607] text-center shadow-inner sm:h-28 sm:w-28">
                <span className="font-heritage text-2xl font-bold leading-none text-[#E6C58B]">
                  AI
                </span>
                <span className="mt-1 text-[9px] font-semibold uppercase tracking-[0.2em] text-[#C69A50]">
                  SILK
                </span>
                <span className="text-[9px] font-semibold uppercase tracking-[0.2em] text-[#C69A50]">
                  STYLIST
                </span>
              </div>
            </div>

            {/* Banner Copy & CTA */}
            <div className="text-center lg:col-span-4 lg:text-left">
              <h2 className="font-heritage text-2xl font-bold uppercase leading-tight text-[#E6C58B] sm:text-3xl">
                Not Sure Which Silk Speaks For You?
              </h2>
              <p className="mt-2 text-xs text-[#F8F2E9]/80">
                Answer a few simple questions and our AI will find the perfect saree for you.
              </p>
              <button
                type="button"
                onClick={() => {
                  setExpanded(true);
                }}
                className="mt-4 inline-flex items-center gap-2 rounded bg-[#D6B479] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-[#210607] shadow-lg transition hover:bg-[#E6C58B]"
              >
                <span>Find My Saree Now</span>
                <Sparkles className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* 5 Numbered Step Icons matching blueprint */}
            <div className="lg:col-span-6">
              <div className="flex flex-wrap justify-center gap-3 text-center sm:grid sm:grid-cols-5 sm:gap-2">
                {STEP_BADGES.map((b) => {
                  const Icon = b.icon;
                  const active = expanded && step === b.num;
                  return (
                    <button
                      key={b.num}
                      type="button"
                      onClick={() => {
                        setExpanded(true);
                        setResults(null);
                        setStep(b.num);
                      }}
                      className="group flex flex-col items-center gap-1.5"
                    >
                      <span
                        className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold ${
                          active
                            ? "bg-[#E6C58B] text-[#210607]"
                            : "border border-[#C69A50]/60 text-[#C69A50]"
                        }`}
                      >
                        {b.num}
                      </span>
                      <div
                        className={`flex h-12 w-12 items-center justify-center rounded-full border transition sm:h-14 sm:w-14 ${
                          active
                            ? "border-[#E6C58B] bg-[#350B0D] text-[#E6C58B]"
                            : "border-[#C69A50]/50 bg-[#210607] text-[#C69A50] group-hover:border-[#E6C58B]"
                        }`}
                      >
                        <Icon className="h-5 w-5" />
                      </div>
                      <span className="text-[9px] font-semibold uppercase tracking-wider text-[#E6C58B]/90">
                        {b.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Interactive 5-Step Quiz Drawer */}
        {expanded && (
          <div className="mt-4 rounded-2xl border border-[#C69A50]/50 bg-white p-4 text-[#2B1916] shadow-xl sm:p-8">
            {results === null ? (
              <>
                <div className="mb-5 flex items-center justify-between border-b border-[#C69A50]/30 pb-3">
                  <div className="flex items-center gap-2">
                    {[1, 2, 3, 4, 5].map((num) => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => setStep(num)}
                        className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${
                          num === step
                            ? "bg-[#350B0D] text-[#E6C58B] ring-2 ring-[#C69A50]"
                            : num < step
                              ? "bg-[#C69A50] text-[#210607]"
                              : "bg-[#F4EADF] text-[#6B5650]"
                        }`}
                      >
                        {num < step ? <Check className="h-3.5 w-3.5" /> : num}
                      </button>
                    ))}
                  </div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#6B5650]">
                    Step {step} of 5
                  </span>
                </div>

                {step === 1 && (
                  <div>
                    <h3 className="font-heritage text-2xl font-bold text-[#350B0D]">
                      1. What is the occasion?
                    </h3>
                    <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                      {OCCASIONS.map((occ) => (
                        <button
                          key={occ}
                          type="button"
                          onClick={() => setOccasion(occ)}
                          className={`rounded-xl border px-4 py-3 text-sm font-semibold transition ${
                            occasion === occ
                              ? "border-[#350B0D] bg-[#350B0D] text-[#E6C58B]"
                              : "border-[#C69A50]/40 bg-[#F8F2E9] text-[#2B1916]"
                          }`}
                        >
                          {occ}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {step === 2 && (
                  <div>
                    <h3 className="font-heritage text-2xl font-bold text-[#350B0D]">
                      2. What is your budget?
                    </h3>
                    <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {BUDGETS.map((b) => (
                        <button
                          key={b.value}
                          type="button"
                          onClick={() => setBudgetRange(b.value)}
                          className={`rounded-xl border px-4 py-3 text-left text-sm font-semibold transition ${
                            budgetRange === b.value
                              ? "border-[#350B0D] bg-[#350B0D] text-[#E6C58B]"
                              : "border-[#C69A50]/40 bg-[#F8F2E9] text-[#2B1916]"
                          }`}
                        >
                          {b.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {step === 3 && (
                  <div>
                    <h3 className="font-heritage text-2xl font-bold text-[#350B0D]">
                      3. Which colours do you prefer?
                    </h3>
                    <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                      {COLORS.map((c) => {
                        const active = colors.includes(c);
                        return (
                          <button
                            key={c}
                            type="button"
                            onClick={() => toggleColor(c)}
                            className={`rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${
                              active
                                ? "border-[#350B0D] bg-[#350B0D] text-[#E6C58B]"
                                : "border-[#C69A50]/40 bg-[#F8F2E9] text-[#2B1916]"
                            }`}
                          >
                            {c}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {step === 4 && (
                  <div>
                    <h3 className="font-heritage text-2xl font-bold text-[#350B0D]">
                      4. What style or weave do you like?
                    </h3>
                    <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {STYLES.map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setStyle(st)}
                          className={`rounded-xl border px-4 py-3 text-left text-sm font-semibold transition ${
                            style === st
                              ? "border-[#350B0D] bg-[#350B0D] text-[#E6C58B]"
                              : "border-[#C69A50]/40 bg-[#F8F2E9] text-[#2B1916]"
                          }`}
                        >
                          {st}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {step === 5 && (
                  <div>
                    <h3 className="font-heritage text-2xl font-bold text-[#350B0D]">
                      5. Who is the saree for?
                    </h3>
                    <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                      {RECIPIENTS.map((rec) => (
                        <button
                          key={rec}
                          type="button"
                          onClick={() => setRecipient(rec)}
                          className={`rounded-xl border px-4 py-3 text-sm font-semibold transition ${
                            recipient === rec
                              ? "border-[#350B0D] bg-[#350B0D] text-[#E6C58B]"
                              : "border-[#C69A50]/40 bg-[#F8F2E9] text-[#2B1916]"
                          }`}
                        >
                          {rec}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {error && <p className="mt-4 text-sm text-red-700">{error}</p>}

                <div className="mt-6 flex items-center justify-between border-t border-[#C69A50]/30 pt-4">
                  <button
                    type="button"
                    disabled={step === 1}
                    onClick={() => setStep((s) => Math.max(1, s - 1))}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#350B0D]/40 px-4 py-2 text-xs font-semibold text-[#350B0D] disabled:opacity-40"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    Back
                  </button>

                  {step < 5 ? (
                    <button
                      type="button"
                      onClick={() => setStep((s) => Math.min(5, s + 1))}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#350B0D] px-6 py-2.5 text-xs font-bold uppercase tracking-wider text-[#E6C58B]"
                    >
                      Next
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => void handleGenerate()}
                      className="inline-flex items-center gap-2 rounded-lg bg-[#C69A50] px-6 py-2.5 text-xs font-bold uppercase tracking-wider text-[#210607]"
                    >
                      <Sparkles className="h-4 w-4" />
                      {loading ? "Matching Live Catalog..." : "Reveal My Sarees"}
                    </button>
                  )}
                </div>
              </>
            ) : (
              <div>
                <div className="mb-5 flex flex-wrap items-center justify-between gap-4 border-b border-[#C69A50]/30 pb-3">
                  <div>
                    <h3 className="font-heritage text-2xl font-bold text-[#350B0D]">
                      Curated Matches for {occasion} ({recipient})
                    </h3>
                    <p className="text-xs text-[#6B5650]">Matched from live in-stock database products</p>
                  </div>
                  <button
                    type="button"
                    onClick={handleReset}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#350B0D] px-3.5 py-2 text-xs font-semibold text-[#350B0D]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Retake Quiz
                  </button>
                </div>

                {results.length > 0 ? (
                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    {results.map((rec) => (
                      <div key={rec.product.id} className="space-y-2">
                        <div className="flex items-center justify-between rounded bg-[#350B0D] px-3 py-1 text-[11px] font-semibold text-[#E6C58B]">
                          <span>{rec.matchScore}% Match</span>
                          <span className="truncate pl-2 font-normal text-[#F8F2E9]/85">
                            {rec.matchReasons[0]}
                          </span>
                        </div>
                        <ProductCard product={rec.product} />
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="rounded-xl bg-[#F8F2E9] p-8 text-center">
                    <p className="font-heritage text-xl font-bold text-[#350B0D]">
                      No published in-stock sarees matched yet.
                    </p>
                    <Link
                      href="/collections"
                      className="mt-4 inline-block rounded-lg bg-[#350B0D] px-5 py-2 text-xs font-bold uppercase text-[#E6C58B]"
                    >
                      Browse All Collections
                    </Link>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
