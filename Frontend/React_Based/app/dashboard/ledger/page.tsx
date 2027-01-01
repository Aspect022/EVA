"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { api } from "@/lib/api-client";
import { useSession } from "@/lib/session-context";
import { Causes, type Cause } from "@/components/pipeline/Causes";

interface Decision {
  problem: string;
  impact: string;
  strategy_chosen: string;
  alternatives_rejected: string;
}
interface Ledger {
  dataset_identity?: { row_meaning?: string } | null;
  user_intent?: { analytical_goal?: string } | null;
  data_integrity?: { modifications: Decision[] } | null;
  hypotheses?: { hypotheses: Cause[] } | null;
  feature_plan?: { features: { name: string; formula: string }[] } | null;
  model_evaluation?: {
    results: Record<
      string,
      { train: number; validation: number; test: number }
    >;
    overfitting_flags: Record<string, boolean>;
    selected_model: string;
  } | null;
}

const ORDER = ["High", "Moderate", "Low"];
const words = (name: string) => name.replace(/([a-z])([A-Z])/g, "$1 $2");

/** Everything the agents wrote down, for a person to read. */
function LedgerView() {
  const asked = useSearchParams().get("session");
  const { sessionId } = useSession();
  const [ledger, setLedger] = useState<Ledger | null>(null);
  const [message, setMessage] = useState("Opening the ledger...");

  useEffect(() => {
    let stale = false;
    (async () => {
      const id =
        asked ??
        sessionId ??
        (await api.listSessions()).find((s) => s.has_hypotheses)?.session_id;
      const gal = id ? ((await api.getGAL(id)) as Ledger) : null;
      if (stale) return;
      if (gal?.data_integrity || gal?.hypotheses) setLedger(gal);
      else
        setMessage(
          "Nothing is written here yet. Analyse a dataset first, and every decision will show up on this page.",
        );
    })().catch(
      () => !stale && setMessage("The ledger could not be opened. Check that EVA's backend is running."),
    );
    return () => {
      stale = true;
    };
  }, [asked, sessionId]);

  if (!ledger)
    return (
      <p role="status" className="text-white/70 p-8">
        {message}
      </p>
    );

  const decisions = ledger.data_integrity?.modifications ?? [];
  const ideas = [...(ledger.hypotheses?.hypotheses ?? [])].sort(
    (a, b) => ORDER.indexOf(a.plausibility) - ORDER.indexOf(b.plausibility),
  );
  const features = ledger.feature_plan?.features ?? [];
  const models = ledger.model_evaluation;

  return (
    <div className="max-w-6xl mx-auto md:mt-4 pb-16 space-y-12 text-white">
      <header className="space-y-4">
        <h2 className="text-4xl font-bold tracking-tight">How EVA got there</h2>
        <p className="text-xl leading-relaxed text-white/85 max-w-4xl">
          {ledger.user_intent?.analytical_goal}
        </p>
        <p className="text-white/70 max-w-4xl">
          {ledger.dataset_identity?.row_meaning}
        </p>
      </header>

      {decisions.length > 0 && (
        <section aria-labelledby="decisions" className="space-y-4">
          <h3 id="decisions" className="text-2xl font-bold">
            What it changed in the data
          </h3>
          <div className="border-y border-white/15 divide-y divide-white/15">
            {decisions.map((d, i) => (
              <details key={i} open={i === 0} className="py-4">
                <summary className="cursor-pointer text-lg font-semibold marker:text-[#F97316]">
                  {d.problem}
                </summary>
                <dl className="mt-4 md:pl-5 grid md:grid-cols-3 gap-6 text-white/80 [&_dt]:font-bold [&_dt]:text-white [&_dt]:mb-1">
                  <div>
                    <dt>Why it matters</dt>
                    <dd>{d.impact}</dd>
                  </div>
                  <div>
                    <dt>What EVA did</dt>
                    <dd>{d.strategy_chosen}</dd>
                  </div>
                  <div>
                    <dt>What it decided against</dt>
                    <dd>{d.alternatives_rejected}</dd>
                  </div>
                </dl>
              </details>
            ))}
          </div>
        </section>
      )}

      {ideas.length > 0 && (
        <section aria-labelledby="ideas" className="space-y-4">
          <h3 id="ideas" className="text-2xl font-bold">
            Its ideas about why
          </h3>
          <Causes items={ideas} />
        </section>
      )}

      {features.length > 0 && (
        <section aria-labelledby="features" className="space-y-4">
          <h3 id="features" className="text-2xl font-bold">
            New columns it suggests
          </h3>
          <dl className="grid md:grid-cols-2 gap-x-10 gap-y-6">
            {features.map((f) => (
              <div key={f.name} className="min-w-0">
                <dt className="font-bold first-letter:uppercase">
                  {f.name.replace(/_/g, " ")}
                </dt>
                <dd className="text-white/80 mt-1">{f.formula}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {models && (
        <section aria-labelledby="models" className="space-y-4">
          <h3 id="models" className="text-2xl font-bold">
            The models it tried
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left min-w-[560px] tabular-nums">
              <thead className="text-white/70">
                <tr className="border-b border-white/15 [&_th]:py-3 [&_th]:pr-5 [&_th]:font-semibold">
                  <th scope="col">Model</th>
                  <th scope="col">Training</th>
                  <th scope="col">Validation</th>
                  <th scope="col">Test</th>
                  <th scope="col">Decision</th>
                </tr>
              </thead>
              <tbody>
                {Object.entries(models.results).map(([name, r]) => {
                  const chosen = name === models.selected_model;
                  return (
                    <tr
                      key={name}
                      className={`border-b border-white/15 [&_td]:py-3 [&_td]:pr-5 ${chosen ? "text-[#F97316] font-semibold" : ""}`}
                    >
                      <th scope="row" className="py-3 pr-5 font-semibold">
                        {words(name)}
                      </th>
                      <td>{r.train.toFixed(2)}</td>
                      <td>{r.validation.toFixed(2)}</td>
                      <td>{r.test.toFixed(2)}</td>
                      <td>
                        {chosen
                          ? "Kept"
                          : models.overfitting_flags[name]
                            ? "Learned the training data by heart"
                            : "Scored lower"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}

export default function LedgerPage() {
  return (
    <Suspense>
      <LedgerView />
    </Suspense>
  );
}
