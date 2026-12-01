import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, Icon, Text, useTheme } from 'react-native-paper';

import { ListingCard } from '@/components/listing-hero/listing-card';
import { useGlassHeaderTrailing, useGlassPage } from '@/components/app-tabs';
import { AnswerHero, HERO_OVERLAP } from '@/components/listing-hero/answer-hero';
import { GlassActions, GlassOpenHero, GlassSurface } from '@/components/overview/glass-home';
import { DateButton } from '@/components/listing-hero/time-scope';
import { DayGroupedList, dayTotals, groupByDay } from '@/components/shared/day-groups';
import { EmailReportSheet } from '@/components/shared/email-report-sheet';
import { LazyListFooter } from '@/components/shared/lazy-list';
import { DotStatusBadge, STATUS_DOT_TONE } from '@/components/shared/status';
import { useShellTabs } from '@/components/shell-tabs';
import { APP_PAGE_LAYOUT } from '@/constants/experiments';
import { Shape } from '@/constants/shape';
import { formatCount, formatInr } from '@/data/common';

import { GlassPaymentDays } from './glass-payment-days';
import { PaymentRow } from './payment-row';
import { ONLINE_TABS, type OnlineView } from './transactions-view';
import { useTransactionsListing } from './use-transactions-listing';

/**
 * Payments → Transactions, "the answer, then the records" (experiment, see
 * constants/experiments.ts). The hero answers "how much did I collect?" for
 * its period, with failures as the one thing to act on; the listing card
 * below holds search, filters (no date: the hero's period covers it), the
 * applied filters as chips, and the day-grouped payments. The hero follows
 * only the scope and its period, never the search or filters, so its number
 * doesn't move while the list is being narrowed; the card says what's left.
 */
export function TransactionsHeroView() {
  const theme = useTheme();
  const listing = useTransactionsListing();
  const { focusSearch, mode, period, setPeriod, onlineView, setOnlineView, search, setSearch, statusFilter, setStatusFilter, refundHint, setRefundHint, lazy, periodRows, filteredRows, visibleRows, resetList, collected, phrase, noun, periodScope, filters, filteredAmount, narrowed } = listing;
  const [emailOpen, setEmailOpen] = useState(false);
  // Glass trial merchants: Home's frosted cards and Allo total (see glass-home.tsx).
  const glass = useGlassPage('payments');
  // Glass: the dates sit in the header's top-right corner.
  useGlassHeaderTrailing(glass ? <DateButton scope={periodScope} glass /> : null, [glass, period.preset, period.custom?.from, period.custom?.to]);
  const changeOnlineView = useCallback((key: string) => setOnlineView(key as OnlineView), [setOnlineView]);
  useShellTabs(mode === 'online' ? { tabs: ONLINE_TABS, activeKey: onlineView, onChange: changeOnlineView } : null);

  if (glass) {
    // The Revolut reference (Figma 6228:461, Merchant + Transfers): the answer on the wash, round actions, then a frosted card per day.
    return (
      <View style={styles.glassContainer}>
        {/* The total follows the dates (in the header's corner) and any refund hint's status filter. */}
        <GlassOpenHero
          amount={filteredAmount}
          line={
            !periodRows.length
              ? `No payments ${phrase}`
              : narrowed
                ? `${formatCount(filteredRows.length)} of ${formatCount(periodRows.length)} payments`
                : `${formatCount(periodRows.length)} ${periodRows.length === 1 ? 'payment' : 'payments'}`
          }
        />
        <GlassActions
          // 48 from the actions to the first day, matching the 48 above the total.
          style={styles.glassActions}
          actions={[
            // Search opens its own page (search across these dates, filters in a sheet); then the page's two options.
            { label: 'Search', icon: 'search', onPress: () => router.push({ pathname: '/payments/search', params: { period: period.preset === 'custom' ? '30d' : period.preset } }) },
            { label: 'Email report', icon: 'envelope', onPress: () => setEmailOpen(true) },
            { label: 'Download', icon: 'download' },
          ]}
        />
        {refundHint && statusFilter === 'success' ? (
          <GlassSurface style={styles.glassHint}>
            <Text variant="bodyMedium" style={styles.flex}>
              Pick the payment to refund. Showing successful payments.
            </Text>
            <Button mode="text" compact onPress={() => { setRefundHint(false); resetList(setStatusFilter)('all'); }}>
              Show all
            </Button>
          </GlassSurface>
        ) : null}
        <GlassPaymentDays rows={filteredRows} visibleRows={visibleRows} lazy={lazy} mode={mode} empty={`No payments ${phrase}.`} />
        <EmailReportSheet visible={emailOpen} onDismiss={() => setEmailOpen(false)} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <AnswerHero
        views={[
          {
            key: 'collected',
            label: APP_PAGE_LAYOUT ? 'Total volume' : 'Collected',
            icon: 'chart-bar',
            // The app pages show the dates in the pill above, so the line just counts.
            line: periodRows.length
              ? `${formatCount(periodRows.length)} ${periodRows.length === 1 ? 'payment' : 'payments'} ${APP_PAGE_LAYOUT ? 'collected' : phrase}`
              : `No payments ${phrase}`,
            amount: collected,
            time: {
              kind: 'range',
              subject: 'payments',
              presets: ['today', 'yesterday', '7d', '30d'],
              value: period,
              onChange: resetList(setPeriod),
              allowCustom: true,
              maxDays: 90,
            },
          },
        ]}
      />

      <ListingCard
        // Rides up over the hero's foot, so the answer and the records join without a seam.
        style={styles.overHero}
        // The list follows the hero's period, so it says which.
        periodPhrase={phrase}
        notice={
          // Only while the list is still on successful payments; changing the status filter ends it.
          refundHint && statusFilter === 'success' ? (
            <View style={[styles.hint, { backgroundColor: theme.colors.surfaceVariant }]} accessibilityRole="summary">
              <Icon source="arrow-u-up-left" size={18} color={theme.colors.onSurfaceVariant} />
              <Text variant="bodyMedium" style={styles.flex}>
                Pick the payment to refund. Showing successful payments.
              </Text>
              <Button
                mode="text"
                compact
                onPress={() => {
                  setRefundHint(false);
                  resetList(setStatusFilter)('all');
                }}>
                Show all
              </Button>
            </View>
          ) : undefined
        }
        search={search}
        onSearchChange={resetList(setSearch)}
        searchPlaceholder={APP_PAGE_LAYOUT ? 'Search trxns' : mode === 'in-store' ? 'Search by any ID' : 'Search by any value'}
        focusSearch={focusSearch}
        filters={filters}
        actions={[
          { label: 'Analytics', icon: 'chart-bar', onPress: () => router.push('/payments/transactions/analytics') },
          ...(mode === 'in-store' ? [{ label: 'Email filtered', icon: 'envelope-simple', onPress: () => setEmailOpen(true) }] : []),
          { label: 'Download filtered', icon: 'download-simple' },
          ...(mode === 'online' ? [{ label: 'Verify IMEI No', icon: 'device-mobile' }] : []),
        ]}
        totals={{ all: periodRows.length, shown: filteredRows.length, amount: filteredRows.reduce((sum, row) => sum + row.amount, 0) }}
        noun={noun}>
        <DayGroupedList
          flat
          groups={groupByDay(visibleRows, (row) => row.date)}
          totals={dayTotals(filteredRows, (row) => row.date, (row) => row.amount)}
          noun={noun}
          empty={periodRows.length ? 'No payments match. Try clearing the search or filters.' : `No payments ${phrase}.`}
          renderRow={(row) => (
            <PaymentRow
              key={row.transactionId}
              amount={formatInr(row.amount)}
              paymentMode={row.paymentMode}
              // The app pages lead with the time (Figma: "10:00 AM • Net banking").
              paymentLabel={APP_PAGE_LAYOUT ? `${row.time} · ${row.paymentLabel}` : row.paymentLabel}
              status={<DotStatusBadge label={row.status.label} tone={STATUS_DOT_TONE[row.status.tone]} />}
              onPress={() => router.push(`/payments/transactions/${row.transactionId}?channel=${mode}`)}
              accessibilityLabel={`${formatInr(row.amount)}, ${row.paymentLabel}, ${row.status.label}`}
            />
          )}
        />
        <LazyListFooter lazy={lazy} total={filteredRows.length} noun="payments" />
      </ListingCard>

      <EmailReportSheet visible={emailOpen} onDismiss={() => setEmailOpen(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 16 },
  // Glass pages: 16 from the screen's edges, as Home (the tab content is padded 8).
  glassContainer: { marginHorizontal: 8, gap: 16 },
  // The actions' own 8 + the page's 16 gap + 24 = 48.
  glassActions: { marginBottom: 24 },
  glassHint: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 16 },
  // The container's gap plus the hero's open foot.
  overHero: { marginTop: -(16 + HERO_OVERLAP) },
  flex: { flex: 1 },
  hint: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingLeft: 12, paddingRight: 4, paddingVertical: 4, borderRadius: Shape.small },
});
