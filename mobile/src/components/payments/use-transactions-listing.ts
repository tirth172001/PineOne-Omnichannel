import { useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';

import { type RangeScope, type RangeValue, rangePhrase, resolveRange } from '@/components/listing-hero/time-scope';
import { displayTimestamp, sortNewestFirst } from '@/components/shared/day-groups';
import { useLazyList } from '@/components/shared/lazy-list';
import { selectFilter } from '@/components/shared/listing';
import type { MoreFilterSelection } from '@/components/shared/more-filters';
import { APP_PAGE_LAYOUT } from '@/constants/experiments';
import { parseDisplayDate, transactionRows } from '@/data/transactions';
import { useBusiness } from '@/hooks/use-business';

import {
  type ListingMode,
  MORE_FILTER_CATEGORIES,
  type OnlineView,
  PAYMENT_MODE_OPTIONS,
  PROVIDER_OPTIONS,
  STATUS_OPTIONS,
  type StatusFilter,
  toStatusFilterKey,
  TRANSACTION_TYPE_OPTIONS,
} from './transactions-view';

/**
 * Payments' listing state, shared by the Payments page and its search page:
 * the channel's payments over a period, narrowed by search and filters, in
 * newest-first, lazily loaded rows, with the filters to show and what they
 * add up to.
 */
export function useTransactionsListing({ initialPeriod }: { initialPeriod?: RangeValue } = {}) {
  const { search: focusSearch, intent } = useLocalSearchParams<{ search?: string; intent?: string }>();
  const { specificChannel: channel } = useBusiness();
  const mode: ListingMode = channel === 'online' ? 'online' : 'in-store';
  // The app pages open on the month (Figma 7152:136293); the hero layout on today.
  const [period, setPeriod] = useState<RangeValue>(initialPeriod ?? { preset: APP_PAGE_LAYOUT ? '30d' : 'today' });
  const [onlineView, setOnlineView] = useState<OnlineView>('order');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [paymentModeFilter, setPaymentModeFilter] = useState<'all' | 'upi' | 'card' | 'netbanking'>('all');
  const [providerFilter, setProviderFilter] = useState('all');
  const [transactionTypeFilter, setTransactionTypeFilter] = useState<'all' | 'order' | 'payment'>('all');
  const [moreFilters, setMoreFilters] = useState<MoreFilterSelection>({});
  const [refundHint, setRefundHint] = useState(false);
  const lazy = useLazyList();

  // "Find a payment" / "Refund a payment" from Overview: refunds start from a successful payment.
  const [lastFocusRequest, setLastFocusRequest] = useState<string | undefined>();
  if (focusSearch !== lastFocusRequest) {
    setLastFocusRequest(focusSearch);
    setRefundHint(intent === 'refund');
    if (intent === 'refund') setStatusFilter('success');
  }
  // Switching channel resets the channel-specific filters and the list, as the web's mode toggle did.
  const [lastMode, setLastMode] = useState(mode);
  if (mode !== lastMode) {
    setLastMode(mode);
    setOnlineView('order');
    setTransactionTypeFilter('all');
    setPaymentModeFilter('all');
    setProviderFilter('all');
    lazy.reset();
  }

  const [lastOnlineView, setLastOnlineView] = useState(onlineView);
  if (onlineView !== lastOnlineView) {
    setLastOnlineView(onlineView);
    lazy.reset();
  }

  const modeRows = useMemo(() => {
    const type = mode === 'in-store' ? 'Payment' : onlineView === 'order' ? 'Order' : 'Payment';
    return transactionRows.filter((row) => row.transactionType === type);
  }, [mode, onlineView]);

  // The hero's dates (and so the list's), ending on the newest day in the data as the web's presets do.
  const periodRows = useMemo(() => {
    const dated = modeRows.map((row) => ({ row, date: parseDisplayDate(row.date, row.time) }));
    const latest = new Date(Math.max(0, ...dated.map((entry) => entry.date?.getTime() ?? 0)));
    const [from, to] = resolveRange(period, latest);
    return dated.filter((entry) => !!entry.date && entry.date >= from && entry.date < to).map((entry) => entry.row);
  }, [modeRows, period]);

  const filteredRows = useMemo(() => {
    const query = search.trim().toLowerCase();
    const transactionModes = moreFilters['transaction-modes'] ?? [];
    return periodRows.filter((row) => {
      if (statusFilter !== 'all' && toStatusFilterKey(row.status.label) !== statusFilter) return false;
      if (mode === 'in-store') {
        if (transactionModes.length && !transactionModes.includes(row.transactionType.toLowerCase())) return false;
        if (paymentModeFilter !== 'all' && row.paymentMode !== paymentModeFilter) return false;
        if (providerFilter !== 'all' && row.provider !== providerFilter) return false;
      } else if (transactionTypeFilter !== 'all') {
        if (row.transactionType !== (transactionTypeFilter === 'order' ? 'Order' : 'Payment')) return false;
      }
      if (!query) return true;
      return [row.orderId, row.transactionId, row.merchantId, row.rrn, row.storeName, row.paymentLabel, row.provider, row.status.label]
        .join(' ')
        .toLowerCase()
        .includes(query);
    });
  }, [mode, moreFilters, paymentModeFilter, periodRows, providerFilter, search, statusFilter, transactionTypeFilter]);

  const sortedRows = useMemo(() => sortNewestFirst(filteredRows, (row) => displayTimestamp(row.date, row.time)), [filteredRows]);
  const visibleRows = sortedRows.slice(0, lazy.count);
  const resetList = <T,>(setter: (value: T) => void) => (value: T) => {
    setter(value);
    lazy.reset();
  };

  // The hero: the period's collection, however the list below is narrowed.
  const collected = periodRows.reduce((sum, row) => sum + row.amount, 0);
  const phrase = rangePhrase(period);
  const noun = { one: 'payment', other: 'payments' };

  const periodScope: RangeScope = {
    kind: 'range',
    subject: 'payments',
    presets: ['today', 'yesterday', '7d', '30d'],
    value: period,
    onChange: resetList(setPeriod),
    allowCustom: true,
    maxDays: 90,
  };

  const filters = [
    selectFilter({ label: 'Status', options: STATUS_OPTIONS, value: statusFilter, onApply: resetList(setStatusFilter) }),
    ...(mode === 'online'
      ? [selectFilter({ label: 'Type', options: TRANSACTION_TYPE_OPTIONS, value: transactionTypeFilter, onApply: resetList(setTransactionTypeFilter) })]
      : [
          selectFilter({ label: 'Mode', options: PAYMENT_MODE_OPTIONS, value: paymentModeFilter, onApply: resetList(setPaymentModeFilter) }),
          selectFilter({ label: 'Provider', options: PROVIDER_OPTIONS, value: providerFilter, onApply: resetList(setProviderFilter) }),
          { type: 'more' as const, categories: MORE_FILTER_CATEGORIES, applied: moreFilters, onApply: resetList(setMoreFilters) },
        ]),
  ];

  const filteredAmount = filteredRows.reduce((sum, row) => sum + row.amount, 0);
  const narrowed = filteredRows.length !== periodRows.length;

  return { focusSearch, intent, mode, period, setPeriod, onlineView, setOnlineView, search, setSearch, statusFilter, setStatusFilter, refundHint, setRefundHint, lazy, periodRows, filteredRows, sortedRows, visibleRows, resetList, collected, phrase, noun, periodScope, filters, filteredAmount, narrowed };
}
