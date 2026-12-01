import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';

import { GlassDayCard, GlassListDay, GlassListRow, GlassSurface } from '@/components/overview/glass-home';
import { dayTotals, groupByDay } from '@/components/shared/day-groups';
import { LazyListFooter, type useLazyList } from '@/components/shared/lazy-list';
import { Fonts } from '@/constants/theme';
import { formatInr } from '@/data/common';
import type { TransactionRecord } from '@/data/transactions';

/** Reicon glyphs for each pay mode on the glass pages. */
const GLASS_MODE_ICON = { upi: 'qr', card: 'card', netbanking: 'bank' } as const;

/**
 * The glass pages' payments (Payments and its search): one frosted card per
 * day with the date and the day's total above it (Revolut's date groups),
 * 32 between days, loading more as the page reaches the end.
 */
export function GlassPaymentDays({
  rows,
  visibleRows,
  lazy,
  mode,
  empty,
}: {
  /** Every payment that matches (for the day totals and the count). */
  rows: TransactionRecord[];
  /** The ones loaded so far, newest first. */
  visibleRows: TransactionRecord[];
  lazy: ReturnType<typeof useLazyList>;
  mode: 'in-store' | 'online';
  empty: string;
}) {
  const totals = dayTotals(rows, (row) => row.date, (row) => row.amount);
  if (!visibleRows.length) {
    return (
      <GlassSurface>
        <Text style={styles.empty}>{empty}</Text>
      </GlassSurface>
    );
  }
  return (
    <View style={styles.days}>
      {groupByDay(visibleRows, (row) => row.date).map((group) => {
        const total = totals.get(group.day)?.amount;
        return (
          <View key={group.day}>
            <GlassListDay label={group.label} total={total === undefined ? undefined : formatInr(total).replace(/\.00$/, '')} />
            <GlassDayCard>
              {group.rows.map((row) => (
                <GlassListRow
                  key={row.transactionId}
                  icon={GLASS_MODE_ICON[row.paymentMode]}
                  title={row.paymentLabel}
                  meta={row.time}
                  status={row.status.label}
                  tone={row.status.tone === 'failed' ? 'danger' : row.status.tone === 'processing' ? 'warning' : row.status.tone === 'success' ? 'success' : 'neutral'}
                  amount={row.amount}
                  onPress={() => router.push(`/payments/transactions/${row.transactionId}?channel=${mode}`)}
                  accessibilityLabel={`${formatInr(row.amount)}, ${row.paymentLabel}, ${row.time}, ${row.status.label}`}
                />
              ))}
            </GlassDayCard>
          </View>
        );
      })}
      <LazyListFooter lazy={lazy} total={rows.length} noun="payments" />
    </View>
  );
}

const styles = StyleSheet.create({
  // 32 between one day's card and the next day's date, so the days read as separate groups.
  days: { gap: 32 },
  empty: { padding: 16, fontFamily: Fonts.regular, fontSize: 14, lineHeight: 20, color: '#5c5c5c' },
});
