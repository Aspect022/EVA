"use client";

import { useState } from "react";
import { Causes, type Cause } from "@/components/pipeline/Causes";
import { ReportView } from "@/components/pipeline/ReportView";

interface TimelineEvent {
  timestamp?: string | null;
  severity: string;
  source: string;
  description: string;
}
interface Step {
  action: string;
  priority: string;
}
export interface LomLedger {
  source_inventory?: {
    total_files: number;
    total_log_entries: number;
    total_metric_points: number;
  } | null;
  timeline?: { events: TimelineEvent[] } | null;
  rca_hypotheses?: { primary_suspect: string; hypotheses: Cause[] } | null;
  rca_report?: {
    executive_summary: string;
    remediation_steps: Step[];
  } | null;
}

interface Props {
  ledger: LomLedger;
  report: React.ComponentProps<typeof ReportView>;
}

const DOT: Record<string, string> = {
  INFO: "bg-white/40",
  WARN: "bg-amber-400",
  ERROR: "bg-[#F97316]",
  CRITICAL: "bg-red-500",
};

const clock = (time?: string | null) =>
  time?.match(/T(\d{2}:\d{2})/)?.[1] ?? "";

/** What happened, who caused it, what speaks for and against that, and what to do now. */
export function InvestigationView({ ledger, report }: Props) {
  const suspects = ledger.rca_hypotheses?.hypotheses ?? [];
  const [showReport, setShowReport] = useState(false);
  const events = ledger.timeline?.events ?? [];
  const steps = ledger.rca_report?.remediation_steps ?? [];
  const files = ledger.source_inventory;

  return (
    <div className="max-w-6xl mx-auto mt-4 md:mt-8 md:px-4 pb-8 space-y-12 text-white">
      <header className="space-y-4">
        <h2 className="text-4xl font-bold tracking-tight">What went wrong</h2>
        <p className="text-xl leading-relaxed text-white/85 max-w-4xl">
          {ledger.rca_report?.executive_summary}
        </p>
        {files && (
          <p className="text-white/60">
            From {files.total_files} files, {files.total_log_entries} log lines
            and {files.total_metric_points} measurements
          </p>
        )}
      </header>

      {suspects.length > 0 && (
        <section aria-labelledby="suspects" className="space-y-4">
          <h3 id="suspects" className="text-2xl font-bold">
            Possible causes
          </h3>
          <Causes items={suspects} />
        </section>
      )}

      {events.length > 0 && (
        <section aria-labelledby="timeline" className="space-y-4">
          <h3 id="timeline" className="text-2xl font-bold">
            What happened, in order
          </h3>
          <ol>
            {events.map((e, i) => (
              <li
                key={i}
                className="grid grid-cols-[56px_20px_1fr] sm:grid-cols-[64px_20px_150px_1fr] gap-x-3 items-start"
              >
                <time className="font-mono text-white/70 pt-px">
                  {clock(e.timestamp)}
                </time>
                <span className="relative flex justify-center self-stretch">
                  <span className="absolute inset-y-0 w-px bg-white/15" />
                  <span
                    className={`relative mt-1.5 w-3 h-3 rounded-full ring-4 ring-black ${DOT[e.severity] ?? DOT.INFO}`}
                  />
                </span>
                <span className="hidden sm:block text-white/60 truncate">
                  {e.source.replace(/^[\w-]+\.(log|csv)\s*\/\s*/, "")}
                </span>
                <span className="text-white/90 pb-4">
                  <span className="sr-only">{e.severity}: </span>
                  {e.description}
                </span>
              </li>
            ))}
          </ol>
        </section>
      )}

      {steps.length > 0 && (
        <section aria-labelledby="steps" className="space-y-4">
          <h3 id="steps" className="text-2xl font-bold">
            What to do now
          </h3>
          <ul className="divide-y divide-white/15 border-y border-white/15">
            {steps.map((s, i) => (
              <li key={i} className="py-3 grid sm:grid-cols-[120px_1fr] gap-x-4">
                <span
                  className={`font-semibold ${s.priority === "Immediate" ? "text-[#F97316]" : "text-white/60"}`}
                >
                  {s.priority}
                </span>
                <span className="text-white/90">{s.action}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {showReport ? (
        <ReportView {...report} />
      ) : (
        <button
          onClick={() => setShowReport(true)}
          className="px-6 py-3 rounded-lg bg-[#F97316] hover:bg-[#EA580C] text-black font-bold"
        >
          Read the full report
        </button>
      )}
    </div>
  );
}
