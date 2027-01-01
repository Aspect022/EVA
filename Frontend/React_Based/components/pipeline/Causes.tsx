"use client";

import { useRef, useState } from "react";

export interface Cause {
  hypothesis: string;
  plausibility: string;
  supporting_evidence: string[];
  contradicting_evidence: string[];
  five_whys?: string[];
  missing_evidence?: string[];
  observation_plain_language?: string;
}

const LABEL: Record<string, string> = {
  High: "Most likely",
  Moderate: "Possible",
  Low: "Unlikely",
};

/** "The root cause is that memory grew" becomes "Memory grew". */
const short = (text: string) => {
  const rest = text.replace(
    /^The (root|most likely) cause( trigger)? is (most likely |that )?/i,
    "",
  );
  return rest.charAt(0).toUpperCase() + rest.slice(1);
};

/** Every idea about a cause, with what speaks for it and against it. */
export function Causes({ items }: { items: Cause[] }) {
  const [open, setOpen] = useState(0);
  const cause = items[open];
  const detail = useRef<HTMLDivElement>(null);
  const choose = (i: number) => {
    setOpen(i);
    // On a small screen the details are below the whole list
    if (window.innerWidth < 1024)
      detail.current?.scrollIntoView({ behavior: "smooth" });
  };
  return (
    <div className="grid lg:grid-cols-[300px_1fr] gap-6 items-start">
      <div className="space-y-2">
        {items.map((item, i) => (
          <button
            key={i}
            onClick={() => choose(i)}
            aria-pressed={i === open}
            className={`w-full text-left rounded-lg border p-4 transition-colors ${
              i === open
                ? "border-[#F97316] bg-[#F97316]/10"
                : "border-white/15 hover:border-white/40"
            }`}
          >
            <span
              className={`block font-semibold ${item.plausibility === "High" ? "text-[#F97316]" : "text-white/60"}`}
            >
              {LABEL[item.plausibility] ?? item.plausibility}
            </span>
            <span className="line-clamp-3 mt-1 text-white/90">
              {short(item.hypothesis)}
            </span>
          </button>
        ))}
      </div>

      {cause && (
        <div ref={detail} className="scroll-mt-4 lg:sticky lg:top-4 min-w-0 break-words rounded-lg border border-white/15 p-4 md:p-6 space-y-6">
          {cause.observation_plain_language && (
            <p className="text-white/80">
              <span className="block font-bold text-white mb-1">
                Seen in the data
              </span>
              {cause.observation_plain_language}
            </p>
          )}
          <p className="text-lg leading-relaxed">{cause.hypothesis}</p>
          <div className="grid md:grid-cols-2 gap-6">
            <Evidence
              title="Speaks for it"
              items={cause.supporting_evidence}
              color="text-emerald-400"
            />
            <Evidence
              title="Speaks against it"
              items={cause.contradicting_evidence}
              color="text-red-400"
            />
          </div>
          {!!cause.missing_evidence?.length && (
            <Evidence
              title="Still missing"
              items={cause.missing_evidence}
              color="text-amber-400"
            />
          )}
          {!!cause.five_whys?.length && (
            <div>
              <h4 className="font-bold mb-2">Asking why, step by step</h4>
              <ol className="space-y-2 list-decimal pl-5 text-white/80 marker:text-[#F97316] marker:font-bold">
                {cause.five_whys.map((why, i) => (
                  <li key={i} className="pl-1">
                    {why.replace(/^\d+[.)]\s*/, "")}
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function Evidence({
  title,
  items,
  color,
}: {
  title: string;
  items: string[];
  color: string;
}) {
  return (
    <div>
      <h4 className={`font-bold mb-2 ${color}`}>{title}</h4>
      {items?.length ? (
        <ul className="space-y-2 text-white/80 list-disc pl-5">
          {items.map((item, i) => (
            <li key={i}>{item}</li>
          ))}
        </ul>
      ) : (
        <p className="text-white/70">Nothing found.</p>
      )}
    </div>
  );
}
