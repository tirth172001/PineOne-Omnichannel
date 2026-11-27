"use client"

/* Ported as-is from the Market Agent prototype; these rules flag prototype
   patterns (copy apostrophes, mock data effects) rather than bugs. */
/* eslint-disable react/no-unescaped-entities, react-hooks/set-state-in-effect, react-hooks/purity, react-hooks/exhaustive-deps, @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars, @next/next/no-img-element */
import { Link, useRouteParams, useRouteSearch } from "@/components/agents/local-ads/router";
import { useEffect, useState } from "react";
import { Plus, Search, ChevronLeft, ChevronRight, Settings2, CheckCircle2, AlertTriangle, Mail, Target, Unlink, Code2, ShieldAlert, RefreshCw, ChevronDown, X, Calendar as CalendarIcon } from "@/components/agents/local-ads/icons";
import { AppShell } from "@/components/agents/local-ads/app-shell";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/agents/local-ads/ui";
import { Calendar } from "@/components/agents/local-ads/ui";
import type { DateRange } from "react-day-picker";
import { Checkbox } from "@/components/agents/local-ads/ui";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/agents/local-ads/ui";
import type { MerchantStatus, StatusMappingRow } from "@/lib/agents/local-ads/campaign-types";
import { MERCHANT_STATUS_META, STATUS_MAPPING, STATUS_TONE_CLASS } from "@/lib/agents/local-ads/campaign-types";
import type { LinkedAccount } from "@/lib/agents/local-ads/linked-account";
import { getDemoScenario, publishedSchedule } from "@/lib/agents/local-ads/demo-scenarios";
import { clearLinkedAccount, DEFAULT_LINKED_ACCOUNT, readLinkedAccount } from "@/lib/agents/local-ads/linked-account";
import { AdsBrandLogo } from "@/components/agents/local-ads/brand-logo";
import { useIsPhone } from "@/components/agents/local-ads/use-is-phone";

type Row = {
  id: string;
  name: string;
  mapping: number; // index into STATUS_MAPPING
  merchant: MerchantStatus;
  budget: string;
  spend: string;
  ctr: string;
  /** Campaign schedule (ISO yyyy-mm-dd). */
  start: string;
  end: string;
  /** Last updated timestamp — drives the default sort order. */
  updated: string;
};

/** Deterministic mock schedule so rows have realistic, stable dates. */
function schedule(i: number) {
  const day = 24 * 60 * 60 * 1000;
  const base = new Date("2026-08-01T00:00:00Z").getTime();
  const start = new Date(base + i * 4 * day);
  const end = new Date(start.getTime() + (14 + (i % 4) * 7) * day);
  const updated = new Date(base + (60 - i * 3) * day - i * 3600 * 1000);
  const iso = (d: Date) => d.toISOString().slice(0, 10);
  return { start: iso(start), end: iso(end), updated: updated.toISOString() };
}

export function formatDay(iso: string) {
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

// One campaign per row of the merchant-status mapping table.
const rows: Row[] = [
  { id: "c1", name: "Weekend Custom Cakes — HSR Layout", mapping: 0, merchant: STATUS_MAPPING[0]!.merchant, budget: "₹1,500/day", spend: "₹8,420", ctr: "5.2%" , ...schedule(0) },
  { id: "c3", name: "Birthday Cake Delivery", mapping: 1, merchant: STATUS_MAPPING[1]!.merchant, budget: "₹800/day", spend: "₹0", ctr: "—" , ...schedule(1) },
  { id: "c4", name: "Wedding Cake Enquiries", mapping: 2, merchant: STATUS_MAPPING[2]!.merchant, budget: "₹1,800/day", spend: "₹9,340", ctr: "4.9%" , ...schedule(2) },
  { id: "c5", name: "New Store Launch — HSR", mapping: 3, merchant: STATUS_MAPPING[3]!.merchant, budget: "₹1,000/day", spend: "—", ctr: "—" , ...schedule(3) },
  { id: "c2", name: "Onam Hampers (draft)", mapping: 4, merchant: STATUS_MAPPING[4]!.merchant, budget: "₹700/day", spend: "—", ctr: "—" , ...schedule(4) },
  { id: "c6", name: "Ganesh Chaturthi Sweets", mapping: 5, merchant: STATUS_MAPPING[5]!.merchant, budget: "₹900/day", spend: "—", ctr: "—" , ...schedule(5) },
  { id: "c6", name: "Ejipura Store — Call Ads", mapping: 6, merchant: STATUS_MAPPING[6]!.merchant, budget: "₹450/day", spend: "—", ctr: "—" , ...schedule(6) },
  { id: "c5", name: "Brand Film — Bakery Story", mapping: 7, merchant: STATUS_MAPPING[7]!.merchant, budget: "₹1,100/day", spend: "—", ctr: "—" , ...schedule(7) },
  { id: "c6", name: "Rakhi Gift Boxes", mapping: 8, merchant: STATUS_MAPPING[8]!.merchant, budget: "₹850/day", spend: "—", ctr: "—" , ...schedule(8) },
  { id: "c1", name: "Summer Coolers — Iced Coffee", mapping: 9, merchant: STATUS_MAPPING[9]!.merchant, budget: "₹700/day", spend: "₹4,120", ctr: "4.6%" , ...schedule(9) },
  { id: "c3", name: "Teacher's Day Cupcakes", mapping: 10, merchant: STATUS_MAPPING[10]!.merchant, budget: "₹600/day", spend: "₹1,980", ctr: "3.2%" , ...schedule(10) },
  { id: "c4", name: "Corporate Orders", mapping: 11, merchant: STATUS_MAPPING[11]!.merchant, budget: "₹500/day", spend: "₹2,340", ctr: "6.1%" , ...schedule(11) },
  { id: "c1", name: "Cake Delivery — HSR Layout", mapping: 12, merchant: STATUS_MAPPING[12]!.merchant, budget: "₹650/day", spend: "₹3,410", ctr: "4.4%" , ...schedule(12) },
  { id: "c2", name: "Diwali Special — 20% off", mapping: 13, merchant: STATUS_MAPPING[13]!.merchant, budget: "₹1,200/day", spend: "₹6,980", ctr: "4.1%" , ...schedule(13) },
  { id: "c1", name: "Festive Combos — HSR Layout", mapping: 14, merchant: STATUS_MAPPING[14]!.merchant, budget: "₹950/day", spend: "₹5,120", ctr: "4.7%" , ...schedule(14) },
];

const PAGE_SIZE = 5;


// Prototype notes for engineering; hidden in the demo.
const SHOW_DEV_NOTES = false

export function Campaigns() {
  const search = useRouteSearch<Record<string, string | undefined>>();
  const [page, setPage] = useState(1);
  const [manageOpen, setManageOpen] = useState(false);
  const [devOpen, setDevOpen] = useState(false);
  const [tokenExpired, setTokenExpired] = useState(false);
  const [linked, setLinked] = useState<LinkedAccount>(DEFAULT_LINKED_ACCOUNT);
  const [selectedStatuses, setSelectedStatuses] = useState<Set<MerchantStatus>>(
    () => new Set(STATUS_MAPPING.map((m) => m.merchant))
  );
  // Date filter — merchants pick which date to filter on, then a range.
  const [dateField, setDateField] = useState<"start" | "end">("start");
  const [dateRange, setDateRange] = useState<DateRange | undefined>();

  useEffect(() => {
    setLinked(readLinkedAccount());
  }, []);

  const inRange = (iso: string) => {
    if (!dateRange?.from) return true;
    const d = new Date(iso).getTime();
    const from = new Date(dateRange.from).setHours(0, 0, 0, 0);
    const to = new Date(dateRange.to ?? dateRange.from).setHours(23, 59, 59, 999);
    return d >= from && d <= to;
  };
  // A campaign just published from the create flow sits on top, under review.
  const published = getDemoScenario(search.published);
  const allRows: Row[] = published
    ? [
        {
          id: `new-${published.id}`,
          name: published.name,
          mapping: 3,
          merchant: STATUS_MAPPING[3]!.merchant,
          budget: `₹${published.budget.toLocaleString("en-IN")}/day`,
          spend: "₹0",
          ctr: "—",
          ...publishedSchedule(published.days),
        },
        ...rows,
      ]
    : rows;
  const filteredRows = allRows
    .filter((r) => selectedStatuses.has(r.merchant))
    .filter((r) => inRange(dateField === "start" ? r.start : r.end))
    // Default order: most recently updated first.
    .sort((a, b) => new Date(b.updated).getTime() - new Date(a.updated).getTime());
  const totalPages = Math.max(1, Math.ceil(filteredRows.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * PAGE_SIZE;
  const visible = filteredRows.slice(start, start + PAGE_SIZE);


  return (
    <AppShell
      title="Campaigns"
      subtitle="All Google Ads managed by your Market Agent."
      mobileAction={false}
      mobileTrailing={
        <button
          type="button"
          onClick={() => setManageOpen(true)}
          aria-label="Manage account"
          className="grid size-10 shrink-0 place-items-center rounded-full text-foreground hover:bg-muted"
        >
          <Settings2 className="h-5 w-5" />
        </button>
      }
      action={
        <div className="flex items-center gap-2">
{SHOW_DEV_NOTES ? (
          <button
            onClick={() => setDevOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-dashed border-border bg-background px-3.5 py-2.5 text-sm font-medium text-muted-foreground hover:bg-muted"
          >
            <Code2 className="h-4 w-4" /> Note for developers, not part of designs
          </button>
) : null}
          <button
            onClick={() => {
              setManageOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-3.5 py-2.5 text-sm font-medium text-foreground hover:bg-muted"
          >
            <Settings2 className="h-4 w-4" /> Manage account
          </button>

          <Link
            to="/campaigns/new"
            className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground hover:opacity-90"
          >
            <Plus className="h-4 w-4" /> New campaign
          </Link>
        </div>
      }
    >
      {!tokenExpired && (
        <div className="mb-4 flex flex-wrap items-center gap-2 sm:gap-3">
          <div className="relative w-full flex-1 sm:min-w-[240px] sm:max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              placeholder="Search campaigns"
              className="h-10 w-full rounded-lg border border-border bg-surface pl-10 pr-4 text-sm placeholder:text-muted-foreground focus:border-ring focus:outline-none focus:ring-3 focus:ring-ring/50"
            />
          </div>
          <StatusFilterDropdown
            selected={selectedStatuses}
            onChange={setSelectedStatuses}
          />
          <DateFilterDropdown
            field={dateField}
            onFieldChange={setDateField}
            range={dateRange}
            onRangeChange={setDateRange}
          />
          <span className="hidden text-xs text-muted-foreground sm:inline">Sorted by last updated</span>
        </div>
      )}

      {tokenExpired ? (
        <div className="mb-4 rounded-xl bg-destructive/10 px-4 py-4">
          <div className="flex flex-wrap items-center gap-3">
            <ShieldAlert className="h-4 w-4 shrink-0 text-destructive" />
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold text-destructive">
                Google Account Link expired — sign in again
              </div>
              <p className="mt-0.5 text-xs text-foreground">
                We've lost access to <span className="font-medium">{linked.name}</span> (
                <span className="font-mono">{linked.customerId}</span>). Live campaigns keep running
                on Google, but your campaign list and reports are hidden until you link again.
              </p>
            </div>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link
              to="/onboarding/$step"
              params={{ step: "step1" }}
              search={{ relink: "1" }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90"
            >
              <RefreshCw className="h-4 w-4" /> Authenticate
            </Link>
            <Link
              to="/onboarding/$step"
              params={{ step: "step1" }}
              search={{ relink: "1" }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-4 py-2 text-sm font-medium text-foreground hover:bg-muted"
            >
              Select / Change MCC
            </Link>
            <Link
              to="/onboarding/$step"
              params={{ step: "step1" }}
              search={{ relink: "1" }}
              onClick={() => {
                clearLinkedAccount();
                setLinked(DEFAULT_LINKED_ACCOUNT);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-destructive/40 bg-background px-4 py-2 text-sm font-medium text-destructive hover:bg-destructive/10"
            >
              <Unlink className="h-4 w-4" /> Disconnect & set up new account
            </Link>
          </div>
        </div>
      ) : (
        <div className="mb-4 flex flex-wrap items-center gap-x-2 gap-y-1 rounded-xl border border-border bg-surface px-4 py-3 text-xs text-muted-foreground">
          <CheckCircle2 className="h-3.5 w-3.5 text-foreground" />
          <span className="text-foreground font-medium">{linked.name}</span>
          <span className="font-mono">{linked.customerId}</span>
          <span className="hidden sm:inline">· {linked.email}</span>
        </div>
      )}

      {!tokenExpired && (
      <div className="overflow-hidden rounded-xl border border-border bg-card">
        {/* Phones: one card per campaign — name and status, then the numbers. */}
        <ul className="divide-y divide-border md:hidden">
          {visible.map((r) => (
            <li key={r.name}>
              <Link
                to="/campaigns/$campaignId"
                params={{ campaignId: r.id }}
                className="flex flex-col gap-3 px-4 py-4 active:bg-surface"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold leading-5 text-foreground">{r.name}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {formatDay(r.start)} – {formatDay(r.end)}
                    </p>
                  </div>
                  <StatusPill row={STATUS_MAPPING[r.mapping]!} />
                </div>
                <dl className="grid grid-cols-3 gap-2 text-xs">
                  {[
                    ["Budget", r.budget],
                    ["Spend", r.spend],
                    ["CTR", r.ctr],
                  ].map(([label, value]) => (
                    <div key={label}>
                      <dt className="text-muted-foreground">{label}</dt>
                      <dd className="mt-0.5 font-medium text-foreground">{value}</dd>
                    </div>
                  ))}
                </dl>
              </Link>
            </li>
          ))}
        </ul>
        <table className="hidden w-full text-sm md:table">
          <thead>
            <tr className="border-b border-border bg-surface text-left text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
              <th className="px-5 py-3 font-medium">Campaign</th>
              <th className="px-5 py-3 font-medium">Status</th>
              <th className="px-5 py-3 font-medium">Start date</th>
              <th className="px-5 py-3 font-medium">End date</th>
              <th className="px-5 py-3 font-medium">Budget</th>
              <th className="px-5 py-3 font-medium">Spend</th>
              <th className="px-5 py-3 font-medium">CTR</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {visible.map((r) => (
              <tr key={r.name} className="hover:bg-surface">
                <td className="px-5 py-4 font-medium text-foreground">
                  <Link
                    to="/campaigns/$campaignId"
                    params={{ campaignId: r.id }}
                    className="hover:text-foreground hover:underline"
                  >
                    {r.name}
                  </Link>
                </td>
                <td className="px-5 py-4">
                  <StatusPill row={STATUS_MAPPING[r.mapping]!} />
                </td>
                <td className="px-5 py-4 text-muted-foreground">{formatDay(r.start)}</td>
                <td className="px-5 py-4 text-muted-foreground">{formatDay(r.end)}</td>
                <td className="px-5 py-4 text-foreground">{r.budget}</td>
                <td className="px-5 py-4 text-foreground">{r.spend}</td>
                <td className="px-5 py-4 text-foreground">{r.ctr}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Pagination */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-surface px-5 py-3">
          <span className="text-xs text-muted-foreground">
            Showing {filteredRows.length ? start + 1 : 0}–{Math.min(start + PAGE_SIZE, filteredRows.length)} of {filteredRows.length}{" "}
            campaigns
          </span>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setPage((p) => Math.max(1, Math.min(totalPages, p) - 1))}
              disabled={safePage === 1}
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-border bg-background px-2.5 text-xs font-medium text-foreground hover:bg-muted disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" /> Previous
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
              <button
                key={p}
                onClick={() => setPage(p)}
                className={`hidden h-8 w-8 rounded-lg text-xs font-medium sm:block ${
 p === safePage
 ? "bg-foreground text-background"
 : "border border-border bg-background text-foreground hover:bg-muted"
 }`}
              >
                {p}
              </button>
            ))}
            <button
              onClick={() => setPage((p) => Math.min(totalPages, Math.min(totalPages, p) + 1))}
              disabled={safePage === totalPages}
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-border bg-background px-2.5 text-xs font-medium text-foreground hover:bg-muted disabled:opacity-40"
            >
              Next <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
      )}

      <Dialog open={manageOpen} onOpenChange={setManageOpen}>
        <DialogContent className="max-w-lg rounded-xl">
          <DialogHeader>
            <DialogTitle>Connected account</DialogTitle>
            <DialogDescription>
              This is the Google account and Google Ads account your Market Agent is using.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2">
            <div className="flex items-start gap-3 rounded-xl border border-border bg-background p-4">
              <AdsBrandLogo brand="google" size={24} className="mt-0.5" />
              <div className="min-w-0 flex-1">
                <div className="text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
                  Google account
                </div>
                <div className="mt-0.5 text-sm font-semibold text-foreground">{linked.email}</div>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-xl bg-primary-soft p-4">
              <AdsBrandLogo brand="google-ads" size={24} className="mt-0.5" />
              <div className="min-w-0 flex-1">
                <div className="text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
                  Google Ads account in use
                </div>
                <div className="mt-0.5 text-sm font-semibold text-foreground">{linked.name}</div>
                <div className="mt-0.5 text-xs text-muted-foreground">
                  <span className="font-mono">{linked.customerId}</span> · {linked.currency}
                </div>
              </div>
              <span className="rounded-full bg-foreground px-2 py-0.5 text-[11px] font-medium uppercase tracking-[0.08em] text-background">
                In use
              </span>
            </div>
          </div>

          <p className="text-xs text-muted-foreground">
            Only one Google Ads account can be active at a time.
          </p>

          <div className="flex items-start gap-2.5 rounded-xl bg-warning/10 p-3.5">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
            <p className="text-xs leading-relaxed text-foreground">
              Changing the account signs you in with Google again. Campaigns already live will keep
              running to completion on{" "}
              <span className="font-medium">{linked.name}</span>, and all new campaigns will be
              created under the account you pick.
            </p>
          </div>

{SHOW_DEV_NOTES ? (
          <div className="rounded-xl bg-muted/40 p-3.5">
            <div className="text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
              Note for developers, not part of designs
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Simulate the Google Ads OAuth refresh token expiring or being revoked. The merchant is
              blocked from creating or editing campaigns and is prompted to authenticate.
            </p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              <button
                onClick={() => {
                  setTokenExpired(true);
                  setManageOpen(false);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-warning/40 bg-background px-3 py-1.5 text-xs font-medium text-foreground hover:bg-warning/10"
              >
                <ShieldAlert className="h-3.5 w-3.5 text-warning" /> Simulate refresh token expired
              </button>
              {tokenExpired && (
                <button
                  onClick={() => setTokenExpired(false)}
                  className="rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-medium text-muted-foreground hover:bg-muted"
                >
                  Reset to connected
                </button>
              )}
            </div>
          </div>
) : null}

          <div className="flex flex-wrap justify-end gap-2 pt-1">
            <button
              onClick={() => setManageOpen(false)}
              className="rounded-lg border border-border bg-background px-4 py-2 text-sm font-medium text-foreground hover:bg-muted"
            >
              Cancel
            </button>
            <Link
              to="/onboarding/$step"
              params={{ step: "step1" }}
              search={{ relink: "1" }}
              onClick={() => {
                clearLinkedAccount();
                setLinked(DEFAULT_LINKED_ACCOUNT);
                setManageOpen(false);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-destructive/40 bg-background px-4 py-2 text-sm font-medium text-destructive hover:bg-destructive/10"
            >
              <Unlink className="h-4 w-4" /> Disconnect & set up new account
            </Link>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={devOpen} onOpenChange={setDevOpen}>
        <DialogContent className="max-w-4xl rounded-xl">
          <DialogHeader>
            <DialogTitle>Note for developers — not part of designs</DialogTitle>
            <DialogDescription>
              How each merchant-facing status is derived from the Google Ads API. The pill shown to
              the merchant is a mapping of CampaignPrimaryStatus + CampaignStatus + the campaign's
              primary status reasons.
            </DialogDescription>
          </DialogHeader>

          <div className="max-h-[60vh] overflow-auto rounded-xl border border-border">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 bg-surface">
                <tr className="border-b border-border text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
                  <th className="px-3 py-2.5 font-medium">Status shown to merchant</th>
                  <th className="px-3 py-2.5 font-medium">CampaignPrimaryStatus</th>
                  <th className="px-3 py-2.5 font-medium">CampaignStatus</th>
                  <th className="px-3 py-2.5 font-medium">Relevant PrimaryStatusReasons</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {STATUS_MAPPING.map((m, i) => (
                  <tr key={i} className="align-top">
                    <td className="px-3 py-2.5">
                      <StatusPill row={m} />
                    </td>
                    <td className="px-3 py-2.5 font-mono text-foreground">{m.primaryStatus}</td>
                    <td className="px-3 py-2.5 font-mono text-foreground">{m.status}</td>
                    <td className="px-3 py-2.5 font-mono text-muted-foreground">
                      {m.reasons.length ? m.reasons.join(", ") : "—"}
                      {m.note ? (
                        <span className="ml-1 font-sans italic">({m.note})</span>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex justify-end pt-1">
            <button
              onClick={() => setDevOpen(false)}
              className="rounded-lg border border-border bg-background px-4 py-2 text-sm font-medium text-foreground hover:bg-muted"
            >
              Close
            </button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Phones: New campaign floats above the list, clear of the content. */}
      {!tokenExpired && <div aria-hidden className="h-16 lg:hidden" />}
      {!tokenExpired && (
        <Link
          to="/campaigns/new"
          className="fixed right-4 bottom-[calc(1.25rem+env(safe-area-inset-bottom))] z-30 inline-flex h-12 items-center gap-2 rounded-full bg-primary pr-5 pl-4 text-sm font-semibold text-primary-foreground shadow-[0_8px_24px_rgba(15,23,42,0.18)] active:scale-95 lg:hidden"
        >
          <Plus className="h-5 w-5" /> New campaign
        </Link>
      )}
    </AppShell>
  );
}

function DateFilterDropdown({
  field,
  onFieldChange,
  range,
  onRangeChange,
}: {
  field: "start" | "end";
  onFieldChange: (f: "start" | "end") => void;
  range: DateRange | undefined;
  onRangeChange: (r: DateRange | undefined) => void;
}) {
  const isPhone = useIsPhone();
  const label = range?.from
    ? `${formatDay(range.from.toISOString())}${range.to ? ` – ${formatDay(range.to.toISOString())}` : ""}`
    : "Any date";
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="inline-flex h-10 items-center gap-2 rounded-lg border border-border bg-background px-3.5 text-sm font-medium text-foreground hover:bg-muted"
        >
          <CalendarIcon className="h-4 w-4 text-muted-foreground" />
          <span>{field === "start" ? "Start date" : "End date"}</span>
          <span className="text-xs text-muted-foreground">{label}</span>
          <ChevronDown className="h-4 w-4 text-muted-foreground" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto rounded-xl border-border bg-card p-3">
        <div className="mb-2 flex items-center gap-1.5">
          {(["start", "end"] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => onFieldChange(f)}
              className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${
 field === f
 ? "border-transparent bg-primary-soft text-foreground"
 : "border-border bg-background text-muted-foreground hover:border-foreground"
 }`}
            >
              {f === "start" ? "Start date" : "End date"}
            </button>
          ))}
          {range?.from && (
            <button
              type="button"
              onClick={() => onRangeChange(undefined)}
              className="ml-auto inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"
            >
              <X className="h-3 w-3" /> Clear
            </button>
          )}
        </div>
        <Calendar
          mode="range"
          selected={range}
          onSelect={onRangeChange}
          numberOfMonths={isPhone ? 1 : 2}
          className="pointer-events-auto p-0"
        />
      </PopoverContent>
    </Popover>
  );
}

const STATUS_FILTER_OPTIONS: { label: string; value: MerchantStatus }[] = [
  { label: "Live", value: "LIVE" },
  { label: "Paused", value: "PAUSED" },
  { label: "Under review", value: "UNDER_REVIEW" },
  { label: "Needs your attention", value: "NEEDS_ATTENTION" },
  { label: "Campaign ended", value: "ENDED" },
  { label: "In draft", value: "DRAFT" },
  { label: "Ad rejected", value: "AD_REJECTED" },
  { label: "Insufficient budget", value: "INSUFFICIENT_BUDGET" },
];

function StatusFilterDropdown({
  selected,
  onChange,
}: {
  selected: Set<MerchantStatus>;
  onChange: (next: Set<MerchantStatus>) => void;
}) {
  const allValues = new Set(STATUS_FILTER_OPTIONS.map((o) => o.value));
  const allSelected = selected.size === allValues.size;
  const noneSelected = selected.size === 0;
  const someSelected = !allSelected && !noneSelected;

  const toggle = (value: MerchantStatus) => {
    const next = new Set(selected);
    if (next.has(value)) next.delete(value);
    else next.add(value);
    onChange(next);
  };

  const toggleAll = () => {
    onChange(allSelected ? new Set<MerchantStatus>() : new Set(allValues));
  };

  const clear = () => onChange(new Set(allValues));

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="inline-flex h-10 items-center gap-2 rounded-lg border border-border bg-background px-3.5 text-sm font-medium text-foreground hover:bg-muted"
        >
          <span>Status</span>
          <span className="rounded-full bg-foreground px-2 py-0.5 text-xs font-semibold text-background">
            {allSelected ? "All" : selected.size}
          </span>
          <ChevronDown className="h-4 w-4 text-muted-foreground" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-72 rounded-xl border-border bg-card p-3">
        <div className="mb-2 flex items-center justify-between px-1">
          <span className="text-xs font-semibold text-foreground">Filter by status</span>
          {!allSelected && (
            <button
              type="button"
              onClick={clear}
              className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"
            >
              <X className="h-3 w-3" /> Reset
            </button>
          )}
        </div>
        <div className="space-y-1">
          <label className="flex cursor-pointer items-center gap-3 rounded-lg px-2 py-2 hover:bg-muted">
            <Checkbox
              checked={allSelected}
              onCheckedChange={toggleAll}
              aria-label="Select all statuses"
            />
            <span className="text-sm font-medium text-foreground">All statuses</span>
          </label>
          <div className="h-px bg-border" />
          {STATUS_FILTER_OPTIONS.map((option) => {
            const checked = selected.has(option.value);
            return (
              <label
                key={option.value}
                className="flex cursor-pointer items-center gap-3 rounded-lg px-2 py-2 hover:bg-muted"
              >
                <Checkbox
                  checked={checked}
                  onCheckedChange={() => toggle(option.value)}
                  aria-label={option.label}
                />
                <span className="flex-1 text-sm text-foreground">{option.label}</span>
                <span
                  className={`h-2 w-2 rounded-full ${
 MERCHANT_STATUS_META[option.value].tone === "positive"
 ? "bg-emerald-500"
 : MERCHANT_STATUS_META[option.value].tone === "danger"
 ? "bg-destructive"
 : MERCHANT_STATUS_META[option.value].tone === "warning"
 ? "bg-warning"
 : "bg-muted-foreground"
 }`}
                />
              </label>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
}

function StatusPill({ row }: { row: StatusMappingRow }) {
  const meta = MERCHANT_STATUS_META[row.merchant];
  const tone = STATUS_TONE_CLASS[meta.tone];
  return (
    <span
      title={`${row.primaryStatus} · ${row.status}${row.reasons.length ? ` · ${row.reasons.join(", ")}` : ""}`}
      className={`inline-flex h-6 shrink-0 items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium whitespace-nowrap ${tone.pill}`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${tone.dot} ${row.merchant === "LIVE" ? "animate-pulse-dot" : ""}`}
      />
      {meta.label}
    </span>
  );
}

