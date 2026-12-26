import React, { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  getGetAdminPaymentsQueryKey,
  customFetch,
  useGetAdminPayments,
  useRecheckAdminPayment,
  type GetAdminPaymentsStatus,
  type getAdminPayments,
} from '@workspace/api-client-react';
import { Loader2, RefreshCw, RotateCcw, Search } from 'lucide-react';
import { useToast } from '../common/Toast';

type GetAdminPaymentsResult = Awaited<ReturnType<typeof getAdminPayments>>;

const statusOptions: Array<{ value: 'all' | GetAdminPaymentsStatus; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'completed', label: 'Completed' },
  { value: 'failed', label: 'Failed' },
  { value: 'cancelled', label: 'Cancelled' },
];

const statusStyles: Record<string, string> = {
  pending: 'border-amber-200 bg-amber-50 text-amber-800',
  completed: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  failed: 'border-rose-200 bg-rose-50 text-rose-800',
  cancelled: 'border-slate-200 bg-slate-100 text-slate-700',
};

const formatAmount = (amountBdt: number) => `৳${amountBdt.toLocaleString('en-BD')}`;
const formatDate = (value: string) =>
  new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Dhaka',
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));
const formatPaymentMethod = (financialEntity?: string | null) =>
  !financialEntity || /\beps\b/i.test(financialEntity) ? 'Online payment' : financialEntity;

export const SuperAdminPaymentsTab: React.FC<{ onPaymentUpdated?: () => void }> = ({ onPaymentUpdated }) => {
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<'all' | GetAdminPaymentsStatus>('all');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [recheckingId, setRecheckingId] = useState<string | null>(null);
  const filter = status === 'all' ? undefined : { status };
  const paymentsQuery = useGetAdminPayments(filter, {
    query: {
      queryKey: [...getGetAdminPaymentsQueryKey(), status, search],
      // The search runs in the database, so older payments are found too.
      queryFn: ({ signal }) => customFetch<GetAdminPaymentsResult>(
        `/api/admin/payments?${new URLSearchParams({ ...filter, ...(search ? { q: search } : {}) })}`, { signal }),
      refetchInterval: 5 * 60_000,
      refetchOnWindowFocus: true,
    },
  });
  const recheckMutation = useRecheckAdminPayment();
  const payments = paymentsQuery.data ?? [];

  const handleRecheck = async (paymentId: string) => {
    if (recheckingId) return;
    setRecheckingId(paymentId);
    try {
      const result = await recheckMutation.mutateAsync({ paymentId });
      await queryClient.invalidateQueries({ queryKey: getGetAdminPaymentsQueryKey() });
      onPaymentUpdated?.();
      const message = result.outcome === 'completed'
        ? 'The provider verified the payment and activated the membership.'
        : result.outcome === 'already_completed'
          ? 'This payment was already verified.'
          : result.outcome === 'pending'
            ? 'The provider still reports this payment as pending.'
            : result.outcome === 'cancelled'
            ? 'The provider reports that this payment was cancelled.'
            : 'The provider did not confirm this payment.';
      showToast('Payment status checked', message, result.outcome === 'completed' || result.outcome === 'already_completed' ? 'success' : 'info');
    } catch (error) {
      showToast('Could not recheck payment', error instanceof Error ? error.message : 'Please try again.', 'error');
    } finally {
      setRecheckingId(null);
    }
  };

  return (
    <section className="space-y-4" aria-labelledby="admin-payments-title">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="admin-payments-title" className="text-lg font-bold text-slate-900">Payments</h2>
          <p className="text-xs text-slate-500">Membership payments and provider verification status.</p>
        </div>
        <button
          type="button"
          onClick={() => void paymentsQuery.refetch()}
          disabled={paymentsQuery.isFetching}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 disabled:opacity-50"
        >
          {paymentsQuery.isFetching ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
          Refresh
        </button>
      </div>

      <form className="flex gap-2" onSubmit={(event) => { event.preventDefault(); setSearch(searchInput.trim()); }}>
        <label className="relative min-w-0 flex-1">
          <span className="sr-only">Search payments</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input value={searchInput} onChange={(event) => setSearchInput(event.target.value)} placeholder="Search name, email, phone, invoice or transaction ID" className="min-h-10 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm" />
        </label>
        <button type="submit" className="min-h-10 rounded-lg bg-[#1f2687] px-4 text-sm font-bold text-white">Search</button>
      </form>

      <div className="flex flex-wrap gap-2" aria-label="Filter payments by status">
        {statusOptions.map((option) => (
          <button
            key={option.value}
            type="button"
            aria-pressed={status === option.value}
            onClick={() => setStatus(option.value)}
            className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
              status === option.value
                ? 'border-[#1f2687] bg-[#1f2687] text-white'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>

      {paymentsQuery.isPending ? (
        <div role="status" className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          <Loader2 className="mx-auto mb-2 h-5 w-5 animate-spin" />Loading payment records…
        </div>
      ) : paymentsQuery.isError ? (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          Payment records could not be loaded. Check Super Admin access and try refreshing.
        </div>
      ) : payments.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          No payment records match this filter.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full min-w-[1050px] text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-[10px] font-bold uppercase tracking-wide text-slate-600">
              <tr>
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Plan</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Method</th>
                <th className="px-4 py-3">Transaction reference</th>
                <th className="px-4 py-3">Status / Date</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {payments.map((payment) => (
                <tr key={payment.id} className="align-top hover:bg-slate-50/70">
                  <td className="max-w-[220px] px-4 py-3">
                    <p className="font-semibold text-slate-900">{payment.userName || 'Unknown user'}</p>
                    <p className="mt-0.5 break-all text-[11px] text-slate-500">{payment.userEmail || payment.userId}</p>
                    {payment.userPhone && <p className="mt-0.5 text-[11px] text-slate-500">{payment.userPhone}</p>}
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-slate-800">{payment.planName || payment.planId}</p>
                    <p className="mt-0.5 font-mono text-[10px] text-slate-400">{payment.invoice}</p>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 font-bold text-slate-900">{formatAmount(payment.amountBdt)}</td>
                  <td className="px-4 py-3 text-slate-700">{formatPaymentMethod(payment.financialEntity)}</td>
                  <td className="max-w-[190px] break-all px-4 py-3 font-mono text-[11px] text-slate-600">
                    {payment.epsTransactionId || 'Reference pending'}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">
                    <span className={`inline-flex rounded-full border px-2 py-0.5 font-bold capitalize ${statusStyles[payment.status] || 'border-slate-200 bg-slate-100 text-slate-700'}`}>
                      {payment.status}
                    </span>
                    <p className="mt-1 text-[10px] text-slate-500">{formatDate(payment.createdAt)}</p>
                    {payment.failureReason && <p className="mt-1 max-w-[220px] whitespace-normal text-[10px] text-rose-700">{payment.failureReason}</p>}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {payment.status !== 'completed' ? (
                      <button
                        type="button"
                        onClick={() => void handleRecheck(payment.id)}
                        disabled={!!recheckingId}
                        className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#1f2687]/20 bg-white px-2.5 py-1.5 font-semibold text-[#1f2687] hover:bg-[#1f2687]/5 disabled:opacity-50"
                      >
                        {recheckingId === payment.id
                          ? <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          : <RotateCcw className="h-3.5 w-3.5" />}
                        Recheck status
                      </button>
                    ) : (
                      <span className="text-[10px] text-slate-400">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="text-[10px] text-slate-400">Showing up to 200 recent payments. Sensitive payment credentials are never displayed here.</p>
    </section>
  );
};
