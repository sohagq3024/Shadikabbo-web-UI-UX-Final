import { useState } from "react";
import { useListAdminPaidUsers, getListAdminPaidUsersQueryKey } from "@workspace/api-client-react";
import type { MatrimonialProfile } from "../../types";
import { ApprovalBadge, approvalOf } from "./ApprovalBadge";
import { BadgeCheck, CreditCard, Eye, Loader2, RefreshCw, Search, ShieldCheck } from "lucide-react";

const formatDate = (value: string | null) => {
  if (!value) return "No expiry";
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Dhaka",
    dateStyle: "medium",
  }).format(new Date(value));
};

interface SuperAdminPaidUsersTabProps {
  isLoadingProfiles?: boolean;
  findProfile: (profileCode: string) => MatrimonialProfile | undefined;
  onOpenProfile: (profile: MatrimonialProfile) => void;
  onSetApproval?: (profile: MatrimonialProfile, status: "active" | "rejected") => Promise<void>;
}

export function SuperAdminPaidUsersTab({ isLoadingProfiles = false, findProfile, onOpenProfile, onSetApproval }: SuperAdminPaidUsersTabProps) {
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = 20;
  const params = {
    page,
    pageSize,
    ...(search ? { q: search } : {}),
  };
  const paidUsersQuery = useListAdminPaidUsers(params, {
    query: {
      queryKey: getListAdminPaidUsersQueryKey(params),
      staleTime: 0,
      refetchInterval: 5 * 60_000,
      refetchOnWindowFocus: true,
    },
  });
  const users = paidUsersQuery.data?.items ?? [];
  const total = paidUsersQuery.data?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));

  return (
    <section className="space-y-4" aria-labelledby="paid-users-title">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="paid-users-title" className="text-lg font-bold text-slate-900">Paid Users</h2>
          <p className="mt-1 text-xs text-slate-500">
            Active packages only. The access type shows whether the plan came from a manual grant or a completed online payment.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void paidUsersQuery.refetch()}
          disabled={paidUsersQuery.isFetching}
          className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 disabled:opacity-50"
        >
          {paidUsersQuery.isFetching ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
          Refresh
        </button>
      </div>

      <form
        className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-white p-3 sm:flex-row"
        onSubmit={(event) => {
          event.preventDefault();
          setPage(1);
          setSearch(searchInput.trim());
        }}
      >
        <label className="relative min-w-0 flex-1">
          <span className="sr-only">Search paid users</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Search name, email, phone, or profile ID"
            className="min-h-10 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm outline-none focus:border-[#1f2687] focus:ring-2 focus:ring-[#1f2687]/10"
          />
        </label>
        <button type="submit" className="min-h-10 rounded-lg bg-[#1f2687] px-4 text-sm font-bold text-white hover:bg-[#17205f]">
          Search
        </button>
      </form>

      <div className="flex flex-wrap gap-2 text-[11px]">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-200 bg-violet-50 px-2.5 py-1 font-semibold text-violet-800">
          <ShieldCheck className="h-3.5 w-3.5" /> Manual access
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 font-semibold text-emerald-800">
          <CreditCard className="h-3.5 w-3.5" /> Online payment verified
        </span>
      </div>

      {paidUsersQuery.isPending ? (
        <div role="status" className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          <Loader2 className="mx-auto mb-2 h-5 w-5 animate-spin" />Loading paid users…
        </div>
      ) : paidUsersQuery.isError ? (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          Paid users could not be loaded. Refresh and try again.
        </div>
      ) : (
        <>
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full min-w-[850px] text-left text-xs">
              <thead className="border-b border-[#11165a] bg-[#1f2687] text-[10px] font-bold uppercase tracking-wide text-white">
                <tr>
                  <th className="px-3 py-3">Client</th>
                  <th className="px-3 py-3">Package</th>
                  <th className="px-3 py-3">Access type</th>
                  <th className="px-3 py-3">Profile access</th>
                  <th className="px-3 py-3">Started</th>
                  <th className="px-3 py-3">Expires</th>
                  <th className="px-3 py-3">Biodata</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-sm text-slate-500">
                      No active paid memberships found.
                    </td>
                  </tr>
                ) : users.map((user) => (
                  <tr key={user.membershipId} className="align-top hover:bg-slate-50/70">
                    <td className="px-3 py-3">
                      <div className="font-semibold text-slate-900">{user.name}</div>
                      <div className="mt-0.5 text-slate-500">{user.profileCode || "No profile ID"}</div>
                      <div className="mt-0.5 text-slate-500">{user.email || user.phone || "No contact details"}</div>
                    </td>
                    <td className="px-3 py-3 font-semibold capitalize text-[#1f2687]">{user.planId}</td>
                    <td className="px-3 py-3">
                      {user.grantType === "payment" ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 font-semibold text-emerald-800">
                          <BadgeCheck className="h-3.5 w-3.5" /> Online payment
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-200 bg-violet-50 px-2.5 py-1 font-semibold text-violet-800">
                          <ShieldCheck className="h-3.5 w-3.5" /> Manual grant
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-3 text-slate-600">{user.canViewAllProfiles ? "All eligible biodata" : "Package access only"}</td>
                    <td className="px-3 py-3 text-slate-600">{formatDate(user.startsAt)}</td>
                    <td className="px-3 py-3 text-slate-600">{formatDate(user.endsAt)}</td>
                    <td className="px-3 py-3">
                      {(() => {
                        const profile = user.profileCode ? findProfile(user.profileCode) : undefined;
                        if (!profile) return <span className="text-slate-400">{isLoadingProfiles ? "Loading…" : "No biodata"}</span>;
                        const completed = profile.registrationStatus !== "draft";
                        return (
                          <div className="flex flex-col items-start gap-1.5">
                            {completed ? <ApprovalBadge profile={profile} /> : <span className="text-amber-700">Unfinished</span>}
                            <div className="flex gap-1.5">
                              <button type="button" data-testid={`open-paid-${profile.id}`} onClick={() => onOpenProfile(profile)} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-semibold text-slate-700 hover:bg-slate-50">
                                <Eye className="h-3.5 w-3.5" /> View / edit
                              </button>
                              {completed && onSetApproval && (approvalOf(profile) === "approved" ? (
                                <button type="button" onClick={() => void onSetApproval(profile, "rejected")} className="rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 font-semibold text-rose-700 hover:bg-rose-50">Hide</button>
                              ) : (
                                <button type="button" onClick={() => void onSetApproval(profile, "active")} className="rounded-lg bg-emerald-600 px-2.5 py-1.5 font-semibold text-white hover:bg-emerald-700">Approve</button>
                              ))}
                            </div>
                          </div>
                        );
                      })()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-between text-[11px] text-slate-500">
            <span>{total} active paid {total === 1 ? "user" : "users"}</span>
            <div className="flex items-center gap-2">
              <button type="button" disabled={page <= 1} onClick={() => setPage((current) => current - 1)} className="rounded border border-slate-200 px-2.5 py-1.5 font-semibold disabled:opacity-40">Previous</button>
              <span>Page {page} of {pageCount}</span>
              <button type="button" disabled={page >= pageCount} onClick={() => setPage((current) => current + 1)} className="rounded border border-slate-200 px-2.5 py-1.5 font-semibold disabled:opacity-40">Next</button>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
