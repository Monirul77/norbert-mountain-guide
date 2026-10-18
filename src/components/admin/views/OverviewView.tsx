"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import AdminShell from "@/components/admin/AdminShell";
import StatCard from "@/components/admin/StatCard";
import { ApiError } from "@/lib/api";
import { fetchStats, type Stats } from "@/lib/admin/adminApi";
import { formatRelative } from "@/lib/admin/formatDate";

const FEED_LABELS: Record<Stats["recent"][number]["type"], { label: string; href: string }> = {
  registration: { label: "Registration", href: "/admin/registrations" },
  feedback: { label: "Feedback", href: "/admin/feedback" },
  skillAssessment: { label: "Skill assessment", href: "/admin/skill-assessments" },
  waiver: { label: "Waiver", href: "/admin/waivers" },
};

export default function OverviewView() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    fetchStats(controller.signal)
      .then(setStats)
      .catch((caught: unknown) => {
        if (controller.signal.aborted) return;
        setError(caught instanceof ApiError ? caught.message : "Something went wrong.");
      });

    return () => controller.abort();
  }, []);

  return (
    <AdminShell
      title="Overview"
      blurb="What has come in, and what is waiting on you."
    >
      {error && (
        <div
          role="alert"
          className="border border-red-400/50 bg-red-400/5 px-4 py-3 font-sans text-[12.5px] text-red-400"
        >
          {error}
        </div>
      )}

      {!stats && !error && (
        <p className="font-sans text-[12.5px] text-t-muted">Loading…</p>
      )}

      {stats && (
        <div className="flex flex-col gap-10">
          <section>
            <h2 className="mb-3 font-sans text-[10px] tracking-[0.2em] uppercase text-t-accent">
              Needs attention
            </h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <StatCard
                label="Pending testimonials"
                value={stats.attention.pendingTestimonials}
                sub="Consented, not yet live"
                href="/admin/feedback"
                emphasis
              />
              <StatCard
                label="Waivers with medical notes"
                value={stats.attention.waiversWithMedicalNotes}
                sub="Encrypted; readable only by the CLI"
                href="/admin/waivers"
              />
              <StatCard
                label="Past retention"
                value={stats.attention.waiversPastRetention}
                sub="Medical notes due for erasure"
                href="/admin/waivers"
                emphasis
              />
            </div>
          </section>

          <section>
            <h2 className="mb-3 font-sans text-[10px] tracking-[0.2em] uppercase text-t-accent">
              Submissions
            </h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard
                label="Registrations"
                value={stats.counts.registrations}
                sub={`${stats.lastSevenDays.registrations} in the last 7 days`}
                href="/admin/registrations"
              />
              <StatCard
                label="Feedback"
                value={stats.counts.feedback}
                sub={`${stats.lastSevenDays.feedback} in the last 7 days`}
                href="/admin/feedback"
              />
              <StatCard
                label="Skill assessments"
                value={stats.counts.skillAssessments}
                sub={`${stats.lastSevenDays.skillAssessments} in the last 7 days`}
                href="/admin/skill-assessments"
              />
              <StatCard
                label="Waivers"
                value={stats.counts.waivers}
                sub={`${stats.lastSevenDays.waivers} in the last 7 days`}
                href="/admin/waivers"
              />
            </div>
          </section>

          <section>
            <h2 className="mb-3 font-sans text-[10px] tracking-[0.2em] uppercase text-t-accent">
              Recent activity
            </h2>
            {stats.recent.length === 0 ? (
              <p className="border border-t-border bg-t-card px-5 py-8 text-center font-sans text-[12.5px] text-t-muted">
                Nothing has come in yet.
              </p>
            ) : (
              <ul className="border border-t-border bg-t-card">
                {stats.recent.map((item) => {
                  const meta = FEED_LABELS[item.type];
                  return (
                    <li
                      key={`${item.type}-${item.id}`}
                      className="border-b border-t-border/60 last:border-b-0"
                    >
                      {/*
                        Links to the list, not to `?id=…`. Opening a waiver is
                        an audited act, and an overview that opened records on
                        the way past would write permanent rows for glances.
                      */}
                      <Link
                        href={meta.href}
                        className="flex flex-wrap items-baseline justify-between gap-3 px-5 py-3 transition-colors duration-150 hover:bg-t-bg-alt"
                      >
                        <span className="font-sans text-[12.5px] text-t-text">
                          <span className="mr-3 font-sans text-[10px] tracking-[0.14em] uppercase text-t-muted">
                            {meta.label}
                          </span>
                          {item.name ?? "—"}
                        </span>
                        <span className="font-sans text-[11.5px] text-t-muted">
                          {formatRelative(item.at)}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      )}
    </AdminShell>
  );
}
