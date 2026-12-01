import { useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GLASS, GlassBackground } from '@/components/overview/glass-home';
import { GlassBackButton } from '@/components/page-header';
import { GlassPaymentDays } from '@/components/payments/glass-payment-days';
import { useTransactionsListing } from '@/components/payments/use-transactions-listing';
import { rangeLabel, type RangePreset } from '@/components/listing-hero/time-scope';
import { SearchField } from '@/components/search-field';
import { FiltersButton } from '@/components/shared/filters-sheet';
import { EndReachedProvider, useEndReached } from '@/components/shared/lazy-list';
import { Fonts } from '@/constants/theme';
import { formatCount, formatInr } from '@/data/common';

const PRESETS: RangePreset[] = ['today', 'yesterday', '7d', '30d', '90d', 'all'];

/**
 * Payments → Search (glass trial merchants, opened from Payments' Search
 * action): the search bar open and focused, Filters as a pill that opens the
 * filters in a bottom sheet, and the matching payments in day cards. Searches
 * the dates Payments was on.
 */
export default function PaymentsSearchScreen() {
  const insets = useSafeAreaInsets();
  const { period } = useLocalSearchParams<{ period?: string }>();
  const preset = PRESETS.find((value) => value === period) ?? '30d';
  const listing = useTransactionsListing({ initialPeriod: { preset } });
  const { search, setSearch, resetList, filters, filteredRows, visibleRows, periodRows, lazy, mode, phrase, filteredAmount, narrowed } = listing;
  const endReached = useEndReached();

  return (
    <View style={styles.page}>
      <GlassBackground />
      <View style={[styles.top, { paddingTop: insets.top + 12 }]}>
        <View style={styles.searchRow}>
          <GlassBackButton fallbackHref="/payments" />
          <View style={styles.searchPill}>
            <SearchField glass autoFocus value={search} onChangeText={resetList(setSearch)} placeholder="Search by amount, ID, mode, store" radius={20} height={40} />
          </View>
        </View>
        <View style={styles.filterRow}>
          <FiltersButton filters={filters} glass="pill" sheet />
          <Text numberOfLines={1} style={styles.scopeNote}>
            {rangeLabel({ preset })}
          </Text>
        </View>
      </View>
      <ScrollView
        {...endReached.scrollProps}
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.results, { paddingBottom: insets.bottom + 32 }]}>
        <EndReachedProvider value={endReached.value}>
          {/* What's matched so far: changes as you type or filter. */}
          <Text accessibilityLiveRegion="polite" style={styles.summary}>
            {narrowed
              ? `${formatCount(filteredRows.length)} of ${formatCount(periodRows.length)} payments · ${formatInr(filteredAmount).replace(/\.00$/, '')}`
              : `${formatCount(periodRows.length)} payments · ${formatInr(filteredAmount).replace(/\.00$/, '')}`}
          </Text>
          <GlassPaymentDays
            rows={filteredRows}
            visibleRows={visibleRows}
            lazy={lazy}
            mode={mode}
            empty={periodRows.length ? 'No payments match. Try another search or clear the filters.' : `No payments ${phrase}.`}
          />
        </EndReachedProvider>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  top: { gap: 12, paddingHorizontal: GLASS.page, paddingBottom: 12 },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  searchPill: { flex: 1, borderRadius: 20, overflow: 'hidden', backgroundColor: 'rgba(255,255,255,0.62)' },
  filterRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  scopeNote: { flexShrink: 1, fontFamily: Fonts.medium, fontSize: 13, lineHeight: 18, color: '#3d3d3d' },
  results: { gap: 16, paddingHorizontal: GLASS.page, paddingTop: 8 },
  summary: { paddingHorizontal: GLASS.inset, fontFamily: Fonts.medium, fontSize: 13, lineHeight: 18, color: '#3d3d3d' },
});
