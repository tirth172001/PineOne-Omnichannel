import { Image } from 'expo-image';
import { Reicon } from '@/components/shared/reicon';
import type { ReiconName } from '@/constants/reicons';
import { type ReactNode, useState } from 'react';
import { Animated, type ImageSourcePropType, LayoutAnimation, type LayoutChangeEvent, type StyleProp, StyleSheet, useWindowDimensions, View, type ViewStyle } from 'react-native';
import { Text, TouchableRipple, useTheme } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BlurView } from 'expo-blur';
import Svg, { Defs, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';

import { useSvgId } from '@/components/shared/hatch';
import { DOT_COLORS, DotStatusBadge, STATUS_DOT_TONE } from '@/components/shared/status';
import { Fonts } from '@/constants/theme';
import { formatInr, type RecentPayment } from '@/data/overview';

import type { OverviewDay } from './overview-card';
import { SearchField } from '@/components/search-field';

import type { ChannelSummary, PaymentSourceSummary } from './today-payments-card';

/**
 * Home in the glass direction (Figma 8489:51790, "PineOne - Omni-channel"),
 * for trial merchants with `glassHome` (FabIndia): a lime gradient behind the
 * whole page, the avatar and a glass store / channel pill at the top, and
 * frosted white cards whose totals sit centred in Allo. Light only, like the
 * design: every colour here is the design's own.
 */

const INK = '#0a0a0a';
const MUTED = '#5c5c5c';
const PAISE = '#737373';
const HAIRLINE = 'rgba(10,10,10,0.06)';
/** Mock "as of" time for the totals, as in the design. */
const UPDATED_AT = '9:30 AM';
/**
 * One spacing scale for the whole page (Figma 8489:51790), so every edge
 * lines up: 16 from the screen, between cards and inside a card's header and
 * hero; 12 for list rows; 24 above and below a hero figure.
 */
export const GLASS = { page: 16, gap: 16, inset: 16, row: 12, hero: 24, radius: 24, top: 8 } as const;
export const GLASS_RADIUS = GLASS.radius;
export const GLASS_GAP = GLASS.gap;

const PINE_LABS_MARK = require('../../../assets/images/overview/pine-labs-mark.svg');
const QR_ICON = require('../../../assets/images/overview/payment-qr.svg');
const LIGHTNING = require('../../../assets/images/overview/lightning.svg');

/**
 * The page's wash (Figma 8489:51790 + its Splash layer): a pale vertical
 * base, lime running down from the top (deepest at the top left), and two
 * soft highlights. Fixed behind the page; never takes touches.
 */
export function GlassBackground({ height }: { height?: number }) {
  const base = useSvgId('glass-base');
  const lime = useSvgId('glass-lime');
  const mint = useSvgId('glass-mint');
  const white = useSvgId('glass-white');
  const window = useWindowDimensions();
  return (
    <View pointerEvents="none" style={[styles.background, { height: height ?? window.height }]}>
      {/* A unit viewBox stretched over the screen: percentage sizes don't fill on iOS. */}
      <Svg width="100%" height="100%" viewBox="0 0 1 1" preserveAspectRatio="none">
        <Defs>
          <LinearGradient id={base} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#cdeea0" />
            <Stop offset="0.22" stopColor="#e0f3c8" />
            <Stop offset="0.48" stopColor="#ecf3e3" />
            <Stop offset="0.75" stopColor="#f2f4ef" />
            <Stop offset="1" stopColor="#f4f5f2" />
          </LinearGradient>
          <LinearGradient id={lime} x1="0.15" y1="0" x2="0.55" y2="0.72">
            <Stop offset="0" stopColor="#6cc400" stopOpacity={1} />
            <Stop offset="0.45" stopColor="#b8f24c" stopOpacity={0.75} />
            <Stop offset="1" stopColor="#e8fbc9" stopOpacity={0} />
          </LinearGradient>
          <RadialGradient id={mint} cx="0.05" cy="0.38" rx="0.6" ry="0.3">
            <Stop offset="0" stopColor="#bfe6cf" stopOpacity={0.75} />
            <Stop offset="1" stopColor="#bfe6cf" stopOpacity={0} />
          </RadialGradient>
          <RadialGradient id={white} cx="0.35" cy="0.45" rx="0.9" ry="0.4">
            <Stop offset="0" stopColor="#ffffff" stopOpacity={0.55} />
            <Stop offset="1" stopColor="#ffffff" stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect width={1} height={1} fill={`url(#${base})`} />
        <Rect width={1} height={1} fill={`url(#${mint})`} />
        <Rect width={1} height={1} fill={`url(#${white})`} />
        <Rect width={1} height={1} fill={`url(#${lime})`} />
      </Svg>
    </View>
  );
}

/**
 * The glass Home's top bar (Figma 8489:51922): the user's initials on a
 * frosted circle (the profile, with unread notifications counted) and the
 * store / channel scope as a frosted pill filling the rest. Clear at the top;
 * once the page scrolls under it, the same wash fades in behind it, so the
 * cards pass beneath.
 */
export function GlassHomeHeader({
  initials,
  avatar,
  scope,
  onPressScope,
  onPressAvatar,
  avatarLabel,
  unreadCount = 0,
  scrollY,
  onLayout,
}: {
  initials: string;
  /** The user's photo; the initials show without one. */
  avatar?: ImageSourcePropType;
  scope: string;
  onPressScope: () => void;
  onPressAvatar: () => void;
  avatarLabel: string;
  unreadCount?: number;
  scrollY: Animated.Value;
  onLayout?: (event: LayoutChangeEvent) => void;
}) {
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const backdrop = scrollY.interpolate({ inputRange: [0, 24], outputRange: [0, 1], extrapolate: 'clamp' });
  return (
    <View onLayout={onLayout} style={[styles.header, { paddingTop: insets.top }]}>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.headerBackdrop, { opacity: backdrop }]}>
        <GlassBackground height={window.height} />
      </Animated.View>
      <View style={styles.headerRow}>
        <View>
          <TouchableRipple
            onPress={onPressAvatar}
            borderless
            accessibilityRole="button"
            accessibilityLabel={`${avatarLabel}. Open profile${unreadCount ? `, ${unreadCount} unread notifications` : ''}`}
            style={[styles.avatar, styles.glassControl]}>
            {avatar ? <Image source={avatar} style={styles.avatarPhoto} contentFit="cover" accessibilityIgnoresInvertColors /> : <Text style={styles.avatarInitials}>{initials}</Text>}
          </TouchableRipple>
          {unreadCount ? <View pointerEvents="none" style={styles.avatarDot} /> : null}
        </View>
        <TouchableRipple
          onPress={onPressScope}
          borderless
          accessibilityRole="button"
          accessibilityLabel={`${scope}. Switch store or channel`}
          style={[styles.scope, styles.glassControl]}>
          <Text numberOfLines={1} style={styles.scopeLabel}>
            {scope}
          </Text>
        </TouchableRipple>
      </View>
    </View>
  );
}

/**
 * Frosted glass, after the Revolut reference (Figma 6228:461): the page's
 * wash blurred behind, white at 55% over it, no rim and no shadow, so the
 * lime shows through. Clips its content to its corners.
 */
export function GlassSurface({ children, radius = GLASS_RADIUS, style }: { children?: ReactNode; radius?: number; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.surface, { borderRadius: radius }, style]}>
      <BlurView intensity={40} tint="light" style={StyleSheet.absoluteFill} />
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.surfaceTint]} />
      {children}
    </View>
  );
}

/** A frosted card (see GlassSurface), 24dp round. */
export function GlassCard({ children }: { children: ReactNode }) {
  return <GlassSurface>{children}</GlassSurface>;
}

/**
 * A glass page's answer, straight on the wash as Revolut's Merchant screen
 * sets it (no card): the label, the total centred in Allo, its line, and the
 * period control under it.
 */
export function GlassOpenHero({ label, amount, line, period }: { label?: string; amount: number; line: string; /** The dates the total covers, set above it. */ period?: ReactNode }) {
  const value = formatInr(amount);
  const dot = value.lastIndexOf('.');
  return (
    <View style={styles.openHero}>
      {period ? <View style={styles.openHeroPeriod}>{period}</View> : null}
      {label ? <Text style={styles.openHeroLabel}>{label}</Text> : null}
      <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6} maxFontSizeMultiplier={1.3} style={styles.openHeroAmount}>
        {dot === -1 ? value : value.slice(0, dot)}
        {dot === -1 ? null : <Text style={styles.openHeroPaise}>{value.slice(dot)}</Text>}
      </Text>
      <Text accessibilityLiveRegion="polite" maxFontSizeMultiplier={1.6} style={styles.heroLine}>
        {line}
      </Text>
    </View>
  );
}

/** A day's records in their own frosted card (Revolut's date groups). */
export function GlassDayCard({ children }: { children: ReactNode }) {
  return <GlassSurface style={styles.dayCard}>{children}</GlassSurface>;
}

export type GlassActionItem = { label: string; icon: ReiconName; onPress?: () => void };

/** Round frosted actions with their names under them (Revolut: Get paid, Payout, Integrations, More). */
export function GlassActions({ actions }: { actions: GlassActionItem[] }) {
  return (
    <View style={styles.actions}>
      {actions.map((action) => (
        <TouchableRipple key={action.label} onPress={action.onPress} borderless accessibilityRole="button" accessibilityLabel={action.label} style={styles.action}>
          <View style={styles.actionContent}>
            <GlassSurface radius={26} style={styles.actionCircle}>
              <View style={styles.actionIcon}>
                <Reicon name={action.icon} size={24} />
              </View>
            </GlassSurface>
            <Text numberOfLines={2} maxFontSizeMultiplier={1.4} style={styles.actionLabel}>
              {action.label}
            </Text>
          </View>
        </TouchableRipple>
      ))}
    </View>
  );
}

/**
 * One record in a glass list, as Revolut's Transfers rows: a round tinted
 * icon, the title with a muted line under it (the status in words, red when
 * it failed), and the amount at the end — struck through when the money
 * never came. No rules, chevrons or badges.
 */
export function GlassListRow({
  icon,
  title,
  meta,
  status,
  tone = 'neutral',
  amount,
  onPress,
  accessibilityLabel,
}: {
  icon: ReiconName;
  title: string;
  meta: string;
  status?: string;
  tone?: 'neutral' | 'success' | 'warning' | 'danger';
  amount: number;
  onPress?: () => void;
  accessibilityLabel?: string;
}) {
  const value = formatInr(amount);
  const dot = value.lastIndexOf('.');
  const failed = tone === 'danger';
  return (
    <TouchableRipple onPress={onPress} accessibilityRole="button" accessibilityLabel={accessibilityLabel}>
      <View style={styles.listRow}>
        <View style={[styles.listIcon, failed && styles.listIconDanger]}>
          <Reicon name={icon} size={20} color={failed ? '#b91c1c' : '#365314'} />
        </View>
        <View style={styles.listText}>
          <Text numberOfLines={1} style={styles.listTitle}>
            {title}
          </Text>
          <Text numberOfLines={2} style={styles.rowMuted}>
            {meta}
            {status ? (
              <>
                {' · '}
                <Text style={tone === 'danger' ? styles.statusDanger : tone === 'warning' ? styles.statusWarning : tone === 'success' ? styles.statusSuccess : styles.statusNeutral}>{status}</Text>
              </>
            ) : null}
          </Text>
        </View>
        <Text style={[styles.listAmount, failed && styles.listAmountVoid]}>
          {dot === -1 ? value : value.slice(0, dot)}
          {dot === -1 ? null : <Text style={[styles.listAmount, styles.listPaise, failed && styles.listAmountVoid]}>{value.slice(dot)}</Text>}
        </Text>
      </View>
    </TouchableRipple>
  );
}

/** A day's heading, on the wash above that day's card (Revolut's date groups): the day, and its total at the end. */
export function GlassListDay({ label, total }: { label: string; total?: string }) {
  return (
    <View accessibilityRole="header" style={styles.listDay}>
      <Text style={styles.listDayLabel}>{label}</Text>
      {total ? <Text style={styles.listDayTotal}>{total}</Text> : null}
    </View>
  );
}

/**
 * What a glass page's total covers, in one quiet row above it: the dates
 * (`leading`, e.g. the date pill), then search and filters as small round
 * buttons — no title, so they don't crowd the page. Search opens the row
 * into a field (✕ closes and clears it); it stays open while there's a query.
 */
export function GlassListControls({
  leading,
  search,
  onSearchChange,
  searchPlaceholder,
  focusRequest,
  filters,
}: {
  leading?: ReactNode;
  search: string;
  onSearchChange: (value: string) => void;
  searchPlaceholder: string;
  /** Opens search (e.g. "Find a payment" from Home). */
  focusRequest?: string;
  /** The filters button (FiltersButton glass). */
  filters?: ReactNode;
}) {
  const [open, setOpen] = useState(Boolean(focusRequest));
  const [lastRequest, setLastRequest] = useState(focusRequest);
  if (focusRequest !== lastRequest) {
    setLastRequest(focusRequest);
    if (focusRequest) setOpen(true);
  }
  const expanded = open || search.length > 0;
  const toggle = (
    <TouchableRipple
      onPress={() => {
        if (expanded) onSearchChange('');
        setOpen(!expanded);
      }}
      borderless
      accessibilityRole="button"
      accessibilityLabel={expanded ? 'Close search' : 'Search'}
      style={styles.controlButton}>
      <Reicon name={expanded ? 'x' : 'search'} size={20} />
    </TouchableRipple>
  );
  if (expanded) {
    return (
      <View style={[styles.controls, styles.controlsSearching]}>
        <View style={styles.controlSearch}>
          <SearchField glass value={search} onChangeText={onSearchChange} placeholder={searchPlaceholder} radius={20} height={40} autoFocus={open} focusRequest={focusRequest} />
        </View>
        {toggle}
      </View>
    );
  }
  return (
    <View style={styles.controls}>
      {leading}
      {toggle}
      {filters}
    </View>
  );
}

/** Today / Yesterday as a pill (Figma 8489:51801): a faint ink track, the picked day white. */
function GlassDaySwitch({ value, onChange, label }: { value: OverviewDay; onChange: (day: OverviewDay) => void; label: string }) {
  const options: { key: OverviewDay; label: string }[] = [
    { key: 'today', label: 'Today' },
    { key: 'yesterday', label: 'Yesterday' },
  ];
  return (
    <View accessibilityRole="tablist" accessibilityLabel={label} style={styles.switch}>
      {options.map((option) => {
        const active = option.key === value;
        return (
          <TouchableRipple
            key={option.key}
            onPress={() => {
              if (active) return;
              LayoutAnimation.configureNext(LayoutAnimation.create(180, 'easeInEaseOut', 'opacity'));
              onChange(option.key);
            }}
            borderless
            hitSlop={{ top: 8, bottom: 8 }}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            style={[styles.switchTab, active && styles.switchTabActive]}>
            <Text style={[styles.switchLabel, { color: active ? INK : MUTED }]}>{option.label}</Text>
          </TouchableRipple>
        );
      })}
    </View>
  );
}

function GlassCardHeader({
  title,
  day = 'today',
  onDayChange,
  switchLabel = '',
  trailing,
}: {
  title: string;
  day?: OverviewDay;
  onDayChange?: (day: OverviewDay) => void;
  switchLabel?: string;
  /** In place of the day switch, e.g. a page's date pill. */
  trailing?: ReactNode;
}) {
  return (
    <View style={styles.cardHeader}>
      <Text accessibilityRole="header" numberOfLines={1} style={styles.cardTitle}>
        {title.toUpperCase()}
      </Text>
      {trailing ?? (onDayChange ? <GlassDaySwitch value={day} onChange={onDayChange} label={switchLabel} /> : null)}
    </View>
  );
}

/**
 * A glass page's answer card (Payments' total volume, and the pages after
 * it): the title with the period control beside it, then the total centred
 * in Allo with its line, the same as Home's cards.
 */
export function GlassPeriodHero({ title, amount, line, period }: { title: string; amount: number; line: string; period?: ReactNode }) {
  return (
    <GlassCard>
      <GlassCardHeader title={title} trailing={period} />
      <GlassHero amount={amount} line={line} />
    </GlassCard>
  );
}

/**
 * The top bar of a glass page other than Home: Back (on pages outside the
 * bar) as a frosted circle, the page's name centred with the store / channel
 * scope under it (opening the switcher), and the page's own actions at the
 * end. Clear at the top; the wash fades in behind it once the page scrolls.
 */
export function GlassPageHeader({
  title,
  scope,
  onPressScope,
  leading,
  trailing,
  scrollY,
  onLayout,
}: {
  title: string;
  scope?: string;
  onPressScope?: () => void;
  leading?: ReactNode;
  trailing?: ReactNode;
  scrollY: Animated.Value;
  onLayout?: (event: LayoutChangeEvent) => void;
}) {
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const backdrop = scrollY.interpolate({ inputRange: [0, 24], outputRange: [0, 1], extrapolate: 'clamp' });
  return (
    <View onLayout={onLayout} style={[styles.header, { paddingTop: insets.top }]}>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.headerBackdrop, { opacity: backdrop }]}>
        <GlassBackground height={window.height} />
      </Animated.View>
      <View style={styles.headerRow}>
        {/* Equal ends keep the title centred on the screen. */}
        <View style={styles.pageHeaderEnd}>{leading}</View>
        <View style={styles.pageHeaderTitle}>
          <Text accessibilityRole="header" numberOfLines={1} style={styles.pageTitle}>
            {title}
          </Text>
          {scope ? (
            <TouchableRipple
              onPress={onPressScope}
              disabled={!onPressScope}
              borderless
              accessibilityRole="button"
              accessibilityLabel={`${scope}. Switch store or channel`}
              hitSlop={{ top: 6, bottom: 6 }}
              style={styles.pageScope}>
              <View style={styles.pageScopeRow}>
                <Text numberOfLines={1} style={styles.pageScopeLabel}>
                  {scope}
                </Text>
                {onPressScope ? <Reicon name="angle-down" size={14} color={MUTED} /> : null}
              </View>
            </TouchableRipple>
          ) : null}
        </View>
        <View style={[styles.pageHeaderEnd, styles.pageHeaderTrailing]}>{trailing}</View>
      </View>
    </View>
  );
}

/** The card's total, centred (Figma 8489:51802): Allo Bold 32/40, paise at 24 and muted, the line under it. */
function GlassHero({ amount, line }: { amount: number; line: string }) {
  const value = formatInr(amount);
  const dot = value.lastIndexOf('.');
  return (
    <View accessible accessibilityLabel={`${value}, ${line}`} style={styles.hero}>
      <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} maxFontSizeMultiplier={1.4} style={styles.heroAmount}>
        {dot === -1 ? value : value.slice(0, dot)}
        {dot === -1 ? null : <Text style={styles.heroPaise}>{value.slice(dot)}</Text>}
      </Text>
      <Text maxFontSizeMultiplier={1.6} style={styles.heroLine}>{line}</Text>
    </View>
  );
}

/** An amount with its paise muted, as the rows show them. */
function RowAmount({ amount }: { amount: number }) {
  const value = formatInr(amount);
  const dot = value.lastIndexOf('.');
  return (
    <Text style={styles.rowValue}>
      {dot === -1 ? value : value.slice(0, dot)}
      {dot === -1 ? null : <Text style={[styles.rowValue, { color: PAISE }]}>{value.slice(dot)}</Text>}
    </Text>
  );
}

function GlassFooter({ label, onPress }: { label: string; onPress?: () => void }) {
  const theme = useTheme();
  return (
    <TouchableRipple onPress={onPress} accessibilityRole="button" style={styles.footer}>
      <Text style={[styles.footerLabel, { color: theme.colors.primary }]}>{label}</Text>
    </TouchableRipple>
  );
}

/**
 * PAYMENTS (Figma 8489:51794): Today / Yesterday, the day's total centred,
 * who processed it (Pine Labs, the partner bank), then Past transactions,
 * which unfolds the latest payments, and the history link.
 */
export function GlassPaymentsCard({
  split,
  totalAmount,
  count,
  sources,
  channels = [],
  onPressChannel,
  recent,
  recentKind,
  day,
  onDayChange,
  onPressPayment,
  onPressHistory,
}: {
  /** What sits under the total: who processed it (and Past transactions), the channels, or the last 3 payments. */
  split: 'sources' | 'channels' | 'recent';
  totalAmount: number;
  count: number;
  sources: PaymentSourceSummary[];
  channels?: ChannelSummary[];
  onPressChannel?: (kind: ChannelSummary['kind']) => void;
  recent: RecentPayment[];
  recentKind: 'in-store' | 'online';
  day: OverviewDay;
  onDayChange: (day: OverviewDay) => void;
  onPressPayment: (transactionId: string) => void;
  onPressHistory: () => void;
}) {
  const [open, setOpen] = useState(false);
  // The latest payments are today's, so Yesterday has none to unfold.
  const latest = day === 'today' ? recent : [];
  const successCount = latest.filter((payment) => payment.status.tone === 'success').length;
  const failedCount = latest.filter((payment) => payment.status.tone === 'failed').length;
  return (
    <GlassCard>
      <GlassCardHeader title="Payments" day={day} onDayChange={onDayChange} switchLabel="Payments for" />
      <GlassHero amount={totalAmount} line={`${count} ${count === 1 ? 'payment' : 'payments'} • Updated ${UPDATED_AT}`} />
      {split === 'channels'
        ? channels.map((channel) => (
            <TouchableRipple
              key={channel.kind}
              onPress={onPressChannel ? () => onPressChannel(channel.kind) : undefined}
              accessibilityRole="button"
              accessibilityLabel={`${channel.label}, ${channel.count} payments, ${formatInr(channel.amount)}`}>
              <View style={[styles.row, styles.paymentRow]}>
                <View style={styles.rowName}>
                  <ChannelIcon kind={channel.kind} />
                  <View style={styles.rowText}>
                    <Text style={styles.rowLabel}>{channel.label}</Text>
                    <Text style={styles.rowMuted}>{channel.count} {channel.count === 1 ? 'payment' : 'payments'}</Text>
                  </View>
                </View>
                <View style={styles.rowEnd}>
                  <RowAmount amount={channel.amount} />
                  <Reicon name="angle-right" size={16} />
                </View>
              </View>
            </TouchableRipple>
          ))
        : null}
      {/* One channel: its last 3 payments, upfront (they're today's, so Yesterday has none). */}
      {split === 'recent' ? latest.map((payment) => <PaymentRow key={payment.transactionId} payment={payment} kind={recentKind} onPress={onPressPayment} />) : null}
      {split !== 'sources' ? null : sources.map((source) => (
        <View key={source.value} accessible accessibilityLabel={`${source.label}, ${source.count} payments, ${formatInr(source.amount)}`} style={styles.row}>
          <View style={styles.rowName}>
            {source.value === 'pinelabs' ? <Image source={PINE_LABS_MARK} style={styles.rowIcon} /> : <Reicon name="bank" size={20} color={MUTED} />}
            <Text style={styles.rowLabel}>{source.label}</Text>
          </View>
          <RowAmount amount={source.amount} />
        </View>
      ))}
      {split === 'sources' && latest.length ? (
        <>
          <TouchableRipple
            onPress={() => {
              LayoutAnimation.configureNext(LayoutAnimation.create(220, 'easeInEaseOut', 'opacity'));
              setOpen((current) => !current);
            }}
            accessibilityRole="button"
            accessibilityState={{ expanded: open }}
            accessibilityLabel={`Past transactions, ${successCount} successful, ${failedCount} failed`}>
            <View style={styles.row}>
              <View style={styles.rowName}>
                <Text style={styles.rowLabel}>Past transactions</Text>
                <CountPill count={successCount} color={DOT_COLORS.success} />
                <CountPill count={failedCount} color={DOT_COLORS.danger} />
              </View>
              <Reicon name={open ? 'angle-up' : 'angle-down'} size={16} />
            </View>
          </TouchableRipple>
          {open ? latest.map((payment) => <PaymentRow key={payment.transactionId} payment={payment} kind={recentKind} onPress={onPressPayment} />) : null}
        </>
      ) : null}
      <GlassFooter label="View payment history" onPress={onPressHistory} />
    </GlassCard>
  );
}

/** One payment: amount and time, its status, opening the payment. */
function PaymentRow({ payment, kind, onPress }: { payment: RecentPayment; kind: ChannelSummary['kind']; onPress: (transactionId: string) => void }) {
  return (
    <TouchableRipple
      onPress={() => onPress(payment.transactionId)}
      accessibilityRole="button"
      accessibilityLabel={`${formatInr(payment.amount)}, ${payment.time}, ${payment.status.label}`}>
      <View style={[styles.row, styles.paymentRow]}>
        <View style={styles.rowName}>
          <ChannelIcon kind={kind} />
          <View style={styles.rowText}>
            <RowAmount amount={payment.amount} />
            <Text style={styles.rowMuted}>{payment.time}</Text>
          </View>
        </View>
        <View style={styles.rowEnd}>
          <DotStatusBadge label={payment.status.label} tone={STATUS_DOT_TONE[payment.status.tone]} />
          <Reicon name="angle-right" size={16} />
        </View>
      </View>
    </TouchableRipple>
  );
}

function ChannelIcon({ kind }: { kind: ChannelSummary['kind'] }) {
  return kind === 'in-store' ? <Image source={QR_ICON} style={styles.rowIcon} /> : <Reicon name="globe" size={20} color={MUTED} />;
}

/** SETTLEMENT (Figma 8489:51847): the day's settled total centred, what's left and the next payout, the history link. */
export function GlassSettlementCard({
  title = 'Net settled',
  settled,
  line,
  remaining,
  nextPayout,
  day,
  onDayChange,
  onPressHistory,
}: {
  title?: string;
  settled: number;
  line: string;
  remaining: number;
  nextPayout: string;
  day: OverviewDay;
  onDayChange: (day: OverviewDay) => void;
  onPressHistory: () => void;
}) {
  return (
    <GlassCard>
      <GlassCardHeader title={title} day={day} onDayChange={onDayChange} switchLabel="Settlement for" />
      <GlassHero amount={settled} line={line} />
      <View accessible style={styles.row}>
        <Text style={styles.rowMuted}>Remaining amount</Text>
        <Text style={styles.rowValue}>{formatInr(remaining)}</Text>
      </View>
      <View accessible style={styles.row}>
        <Text style={styles.rowMuted}>Next payout</Text>
        <Text style={styles.rowValue}>{day === 'today' ? nextPayout : 'Settled'}</Text>
      </View>
      <GlassFooter label="View settlement history" onPress={onPressHistory} />
    </GlassCard>
  );
}

/** On-Demand settlement (Figma 8489:51889): white, washed indigo from the left; the mark, the line and Settle now in one row. */
export function GlassOnDemandBanner({ onPress }: { onPress: () => void }) {
  const theme = useTheme();
  const wash = useSvgId('glass-on-demand');
  const label = 'Get money in your bank today via On-Demand settlement';
  return (
    <View style={styles.cardShadow}>
      <TouchableRipple onPress={onPress} borderless accessibilityRole="button" accessibilityLabel={`${label}. Settle now`} style={[styles.card, styles.banner]}>
        <View>
          <Svg style={StyleSheet.absoluteFill} viewBox="0 0 1 1" preserveAspectRatio="none">
            <Defs>
              <LinearGradient id={wash} x1="0" y1="0" x2="1" y2="0">
                <Stop offset="0" stopColor="#4f46e5" stopOpacity={0.25} />
                <Stop offset="1" stopColor="#4f46e5" stopOpacity={0} />
              </LinearGradient>
            </Defs>
            <Rect width={1} height={1} fill={`url(#${wash})`} />
          </Svg>
          <View style={styles.bannerContent}>
            <Image source={LIGHTNING} style={styles.bannerIcon} />
            <Text style={styles.bannerLabel}>{label}</Text>
            <Text style={[styles.bannerAction, { color: theme.colors.primary }]}>Settle now</Text>
          </View>
        </View>
      </TouchableRipple>
    </View>
  );
}

function CountPill({ count, color }: { count: number; color: string }) {
  if (!count) return null;
  return (
    <View style={styles.countPill}>
      <View style={[styles.countDot, { backgroundColor: color }]} />
      <Text style={styles.countLabel}>{count}</Text>
    </View>
  );
}

/** The frosted card face, for cards built elsewhere (a listing's records): clip inside this, put glassCardStyle's shadow outside. */
export const glassCardFace = {
  borderRadius: GLASS_RADIUS,
  backgroundColor: 'rgba(255,255,255,0.86)',
  borderWidth: 1,
  borderColor: 'rgba(255,255,255,0.9)',
} as const;

/** The frosted card's soft green-tinted lift alone, for a wrapper around glassCardFace. */
export const glassCardShadow = {
  borderRadius: GLASS_RADIUS,
  shadowColor: '#1f3b0d',
  shadowOpacity: 0.06,
  shadowRadius: 10,
  shadowOffset: { width: 0, height: 6 },
  elevation: 2,
} as const;

/** The frosted card look, for cards built elsewhere (Explore products). */
export const glassCardStyle = {
  borderRadius: GLASS_RADIUS,
  // No blur on a plain View: a touch more white than GlassSurface's tint, so it reads the same.
  backgroundColor: 'rgba(255,255,255,0.62)',
} as const;

const NUMERIC = { fontVariant: ['tabular-nums', 'stylistic-one'] as ('tabular-nums' | 'stylistic-one')[] };

const styles = StyleSheet.create({
  background: { position: 'absolute', top: 0, left: 0, right: 0 },
  header: { position: 'absolute', top: 0, left: 0, right: 0 },
  headerBackdrop: { overflow: 'hidden' },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: GLASS.page, paddingVertical: 12 },
  glassControl: {
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#1f3b0d',
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
  },
  avatar: { width: 40, overflow: 'hidden', backgroundColor: 'rgba(255,255,255,0.65)' },
  avatarPhoto: { width: 40, height: 40 },
  avatarInitials: { fontFamily: Fonts.semiBold, fontSize: 14, lineHeight: 20, color: '#365314' },
  avatarDot: { position: 'absolute', top: 1, right: 1, width: 10, height: 10, borderRadius: 5, borderWidth: 2, borderColor: '#ffffff', backgroundColor: '#dc2626' },
  scope: { flex: 1, paddingLeft: 14, paddingRight: 12, backgroundColor: 'rgba(255,255,255,0.55)' },
  scopeLabel: { fontFamily: Fonts.medium, fontSize: 14, lineHeight: 20, letterSpacing: -0.21, color: '#262626' },

  pageHeaderEnd: { width: 40, minHeight: 40, justifyContent: 'center' },
  pageHeaderTrailing: { alignItems: 'flex-end' },
  pageHeaderTitle: { flex: 1, alignItems: 'center', minWidth: 0 },
  pageTitle: { fontFamily: Fonts.semiBold, fontSize: 16, lineHeight: 22, color: INK },
  pageScope: { borderRadius: 8, paddingHorizontal: 6 },
  pageScopeRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  pageScopeLabel: { flexShrink: 1, fontFamily: Fonts.regular, fontSize: 13, lineHeight: 18, color: MUTED },
  surface: { overflow: 'hidden' },
  surfaceTint: { backgroundColor: 'rgba(255,255,255,0.55)' },
  openHero: { alignItems: 'center', gap: 2, paddingTop: 32, paddingBottom: 8, paddingHorizontal: GLASS.inset },
  openHeroLabel: { fontFamily: Fonts.medium, fontSize: 14, lineHeight: 20, color: '#262626' },
  openHeroAmount: { maxWidth: '100%', fontFamily: Fonts.figure, fontSize: 40, lineHeight: 48, letterSpacing: -1.4, color: INK, ...NUMERIC },
  openHeroPaise: { fontFamily: Fonts.figure, fontSize: 28, letterSpacing: -1, color: MUTED },
  openHeroPeriod: { alignSelf: 'stretch', marginBottom: 12 },
  actions: { flexDirection: 'row', justifyContent: 'space-around', paddingVertical: 8 },
  action: { flex: 1, maxWidth: 96, borderRadius: 12 },
  actionContent: { alignItems: 'center', gap: 8, paddingVertical: 4 },
  actionCircle: { width: 52, height: 52 },
  actionIcon: { width: 52, height: 52, alignItems: 'center', justifyContent: 'center' },
  actionLabel: { fontFamily: Fonts.medium, fontSize: 13, lineHeight: 16, color: '#262626', textAlign: 'center' },
  // 8 above and below each row: 16 between rows, and 16 from a day's heading to its first row.
  listRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, paddingHorizontal: GLASS.inset, paddingVertical: 8 },
  // A day's card: 8 more above the first row and below the last, so the rows sit 16 from its edges.
  dayCard: { paddingVertical: 8 },
  listIcon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: '#e4f3cf' },
  listIconDanger: { backgroundColor: '#fde8e8' },
  listText: { flex: 1, gap: 2, minWidth: 0 },
  listTitle: { fontFamily: Fonts.medium, fontSize: 16, lineHeight: 22, color: INK },
  listAmount: { fontFamily: Fonts.medium, fontSize: 16, lineHeight: 22, color: INK, ...NUMERIC },
  listPaise: { color: PAISE },
  listAmountVoid: { color: MUTED, textDecorationLine: 'line-through' },
  statusDanger: { color: '#b91c1c' },
  // Paper's nested Text resets to ink, so the muted grey is set again.
  statusNeutral: { color: MUTED },
  // Green-700: 5:1 on the frosted white.
  statusSuccess: { color: '#15803d' },
  statusWarning: { color: '#92400e' },
  // A day's heading sits on the wash, 8 above its card, lined up with the card's content (16 in).
  listDay: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 12, paddingHorizontal: GLASS.inset, paddingBottom: 8 },
  listDayLabel: { fontFamily: Fonts.semiBold, fontSize: 14, lineHeight: 20, color: '#262626', ...NUMERIC },
  listDayTotal: { fontFamily: Fonts.medium, fontSize: 14, lineHeight: 20, color: MUTED, ...NUMERIC },
  // Dates, search and filters: one centred row of 40dp white controls, 8 apart.
  controls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 40 },
  controlsSearching: { alignSelf: 'stretch', paddingHorizontal: GLASS.inset },
  controlSearch: { flex: 1, borderRadius: 20, overflow: 'hidden', backgroundColor: 'rgba(255,255,255,0.62)' },
  controlButton: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.62)' },
  cardShadow: { borderRadius: GLASS_RADIUS, shadowColor: '#1f3b0d', shadowOpacity: 0.06, shadowRadius: 10, shadowOffset: { width: 0, height: 6 }, elevation: 2 },
  card: {
    borderRadius: GLASS_RADIUS,
    backgroundColor: 'rgba(255,255,255,0.86)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.9)',
    overflow: 'hidden',
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, minHeight: 32 + GLASS.inset, paddingTop: GLASS.inset, paddingHorizontal: GLASS.inset },
  cardTitle: { flexShrink: 1, fontFamily: Fonts.medium, fontSize: 12, lineHeight: 16, letterSpacing: 0.6, color: MUTED },
  switch: { flexDirection: 'row', flexShrink: 0, gap: 4, padding: 4, borderRadius: 16, backgroundColor: 'rgba(10,10,10,0.05)' },
  switchTab: { minHeight: 24, justifyContent: 'center', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 12 },
  switchTabActive: { backgroundColor: '#ffffff', shadowColor: '#000000', shadowOpacity: 0.08, shadowRadius: 2, shadowOffset: { width: 0, height: 1 }, elevation: 1 },
  switchLabel: { fontFamily: Fonts.medium, fontSize: 14, lineHeight: 20 },
  hero: { alignItems: 'center', gap: 4, paddingVertical: GLASS.hero, paddingHorizontal: GLASS.inset },
  heroAmount: { maxWidth: '100%', fontFamily: Fonts.figure, fontSize: 32, lineHeight: 40, letterSpacing: -1.1, color: INK, ...NUMERIC },
  heroPaise: { fontFamily: Fonts.figure, fontSize: 24, letterSpacing: -0.8, color: MUTED },
  heroLine: { fontFamily: Fonts.regular, fontSize: 14, lineHeight: 18, letterSpacing: -0.35, color: MUTED, textAlign: 'center', ...NUMERIC },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, minHeight: 45, paddingHorizontal: GLASS.row, paddingVertical: GLASS.row, borderTopWidth: 1, borderTopColor: HAIRLINE },
  paymentRow: { paddingVertical: 10 },
  rowName: { flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1 },
  rowText: { gap: 2, flexShrink: 1 },
  rowEnd: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  rowIcon: { width: 20, height: 20 },
  rowLabel: { flexShrink: 1, fontFamily: Fonts.medium, fontSize: 14, lineHeight: 20, color: INK },
  rowMuted: { fontFamily: Fonts.regular, fontSize: 14, lineHeight: 20, letterSpacing: -0.35, color: MUTED, ...NUMERIC },
  rowValue: { fontFamily: Fonts.medium, fontSize: 14, lineHeight: 20, color: INK, ...NUMERIC },
  footer: { alignItems: 'center', justifyContent: 'center', minHeight: 48, paddingVertical: 8, paddingHorizontal: 24, borderTopWidth: 1, borderTopColor: HAIRLINE },
  footerLabel: { fontFamily: Fonts.medium, fontSize: 14, lineHeight: 20 },
  countPill: { flexDirection: 'row', alignItems: 'center', gap: 4, height: 20, paddingLeft: 7, paddingRight: 9, borderRadius: 10, borderWidth: 1, borderColor: HAIRLINE },
  countDot: { width: 5, height: 5, borderRadius: 2.5 },
  countLabel: { fontFamily: Fonts.medium, fontSize: 10, lineHeight: 14, color: INK, ...NUMERIC },
  banner: { backgroundColor: '#ffffff', borderColor: '#ffffff' },
  bannerContent: { flexDirection: 'row', alignItems: 'center', gap: GLASS.inset, padding: GLASS.inset },
  bannerIcon: { width: 24, height: 24 },
  bannerAction: { fontFamily: Fonts.medium, fontSize: 14, lineHeight: 20, textDecorationLine: 'underline' },
  bannerLabel: { flex: 1, fontFamily: Fonts.medium, fontSize: 14, lineHeight: 20, color: INK },
});

