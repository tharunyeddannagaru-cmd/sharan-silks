import React from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";

export function OrnamentHeading({
  title,
  viewAllHref,
}: {
  title: string;
  viewAllHref?: string;
}) {
  return (
    <div className="relative flex items-center justify-center">
      <div className="flex items-center gap-3 sm:gap-5">
        {/* Left ornamental filigree */}
        <svg
          viewBox="0 0 80 18"
          className="hidden h-4 w-16 text-[#C69A50] sm:block sm:w-20"
          fill="none"
        >
          <path
            d="M2 9h44M46 9c4-5 10-7 16-4 4 2 4 6 0 8-4 2-9 0-9-4 0-3 3-5 6-4M66 9h12"
            stroke="currentColor"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
          <circle cx="74" cy="9" r="2" fill="currentColor" />
        </svg>

        <h2 className="text-center font-heritage text-2xl font-bold uppercase tracking-[0.08em] text-[#350B0D] sm:text-3xl">
          {title}
        </h2>

        {/* Right ornamental filigree */}
        <svg
          viewBox="0 0 80 18"
          className="hidden h-4 w-16 scale-x-[-1] text-[#C69A50] sm:block sm:w-20"
          fill="none"
        >
          <path
            d="M2 9h44M46 9c4-5 10-7 16-4 4 2 4 6 0 8-4 2-9 0-9-4 0-3 3-5 6-4M66 9h12"
            stroke="currentColor"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
          <circle cx="74" cy="9" r="2" fill="currentColor" />
        </svg>
      </div>

      {viewAllHref && (
        <Link
          href={viewAllHref}
          className="absolute right-0 hidden items-center gap-1 rounded border border-[#C69A50]/60 bg-white px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#350B0D] transition hover:bg-[#350B0D] hover:text-[#E6C58B] sm:inline-flex"
        >
          <span>View All</span>
          <ChevronRight className="h-3 w-3" />
        </Link>
      )}
    </div>
  );
}
