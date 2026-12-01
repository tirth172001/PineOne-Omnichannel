import MaskedView from '@react-native-masked-view/masked-view';
import { Image } from 'expo-image';
import { type ReactNode, useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { useSvgId } from '@/components/shared/hatch';

import { GlassBackground } from './glass-home';

/**
 * The glass trial's launch (merchants with `glassHome`, opening on Home):
 *   1. the lime wash fades in and a band of light sweeps across it;
 *   2. the Pine Labs One logo comes in and a shimmer runs over its letters;
 *   3. the splash fades out, the wash comes down from the top of Home, and
 *      Home's header and cards rise in one after another (GlassReveal).
 * Once per app launch; Home returned to later is simply there.
 */

const LOGO = require('../../../assets/images/login/pine-labs-one.svg');
// The logo's own proportions (viewBox 75.97 × 26.67), shown 180 wide.
const LOGO_WIDTH = 180;
const LOGO_HEIGHT = Math.round((LOGO_WIDTH * 26.6667) / 75.9706);

/** Home's reveal, 0 (hidden) → 1 (in place): driven by the splash, read by GlassReveal and the wash. */
const intro = { played: false, reveal: new Animated.Value(1) };

/**
 * Whether this mount plays the launch: the first glass Home of the app's
 * life does (and hides Home until the splash hands over); any later one
 * doesn't.
 */
export function useGlassIntro(enabled: boolean) {
  const [playing, setPlaying] = useState(() => {
    if (!enabled || intro.played) return false;
    intro.played = true;
    intro.reveal.setValue(0);
    return true;
  });
  return { playing, done: () => setPlaying(false), reveal: intro.reveal };
}

/** Rises Home's piece `index` in as the splash hands over (0 = first). Static once the launch has played. */
export function GlassReveal({ index, children }: { index: number; children: ReactNode }) {
  const start = 0.2 + index * 0.1;
  const range = { inputRange: [start, start + 0.4], extrapolate: 'clamp' as const };
  return (
    <Animated.View
      style={{
        opacity: intro.reveal.interpolate({ ...range, outputRange: [0, 1] }),
        transform: [{ translateY: intro.reveal.interpolate({ ...range, outputRange: [24, 0] }) }],
      }}>
      {children}
    </Animated.View>
  );
}

/** The page wash behind Home, coming down from the top as the splash hands over. */
export function GlassRevealBackground() {
  const { height } = useWindowDimensions();
  const range = { inputRange: [0, 0.55], extrapolate: 'clamp' as const };
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        StyleSheet.absoluteFill,
        {
          opacity: intro.reveal.interpolate({ ...range, outputRange: [0, 1] }),
          transform: [{ translateY: intro.reveal.interpolate({ ...range, outputRange: [-height * 0.45, 0] }) }],
        },
      ]}>
      <GlassBackground />
    </Animated.View>
  );
}

/** The launch overlay itself; calls `onDone` once Home has taken over. */
export function GlassSplash({ onDone }: { onDone: () => void }) {
  const { width, height } = useWindowDimensions();
  const [wash] = useState(() => new Animated.Value(0));
  const [sweep] = useState(() => new Animated.Value(0));
  const [logo] = useState(() => new Animated.Value(0));
  const [shine] = useState(() => new Animated.Value(0));
  const [out] = useState(() => new Animated.Value(1));
  const [touchable, setTouchable] = useState(true);

  useEffect(() => {
    const ease = Easing.inOut(Easing.cubic);
    const run = Animated.sequence([
      // 1. The wash, then light across it.
      Animated.timing(wash, { toValue: 1, duration: 500, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.parallel([
        Animated.timing(sweep, { toValue: 1, duration: 1000, easing: ease, useNativeDriver: true }),
        // 2. The logo arrives as the light passes the middle…
        Animated.sequence([Animated.delay(550), Animated.timing(logo, { toValue: 1, duration: 450, easing: Easing.out(Easing.back(1.4)), useNativeDriver: true })]),
      ]),
      // …and shimmers.
      Animated.timing(shine, { toValue: 1, duration: 850, easing: ease, useNativeDriver: true }),
      Animated.delay(150),
    ]);
    run.start(({ finished }) => {
      if (!finished) return;
      setTouchable(false);
      // 3. Hand over: the splash fades while Home's wash and cards come in.
      Animated.parallel([
        Animated.timing(out, { toValue: 0, duration: 450, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        Animated.timing(intro.reveal, { toValue: 1, duration: 1300, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      ]).start(() => onDone());
    });
    return () => run.stop();
  }, [wash, sweep, logo, shine, out, onDone]);

  const band = Math.max(width, height) * 0.5;
  return (
    <Animated.View pointerEvents={touchable ? 'auto' : 'none'} style={[StyleSheet.absoluteFill, styles.overlay, { opacity: out }]} accessibilityLabel="Pine Labs One">
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: wash }]}>
        <GlassBackground />
      </Animated.View>
      {/* A soft diagonal band of light, top-left to bottom-right. */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.band,
          {
            width: band,
            height: height * 1.6,
            top: -height * 0.3,
            transform: [{ translateX: sweep.interpolate({ inputRange: [0, 1], outputRange: [-band * 1.2, width + band * 0.2] }) }, { rotate: '18deg' }],
          },
        ]}>
        <LightBand opacity={0.55} />
      </Animated.View>

      <View style={styles.center}>
        <Animated.View style={{ opacity: logo, transform: [{ scale: logo.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1] }) }] }}>
          <LogoImage />
          {/* The shimmer, cut to the logo's own shapes. */}
          <MaskedView style={StyleSheet.absoluteFill} maskElement={<LogoImage />}>
            <Animated.View
              style={{
                width: LOGO_WIDTH * 0.45,
                height: LOGO_HEIGHT * 2,
                marginTop: -LOGO_HEIGHT / 2,
                transform: [{ translateX: shine.interpolate({ inputRange: [0, 1], outputRange: [-LOGO_WIDTH * 0.5, LOGO_WIDTH * 1.05] }) }, { rotate: '18deg' }],
              }}>
              <LightBand opacity={0.95} />
            </Animated.View>
          </MaskedView>
        </Animated.View>
      </View>
    </Animated.View>
  );
}

function LogoImage() {
  return <Image source={LOGO} style={{ width: LOGO_WIDTH, height: LOGO_HEIGHT }} contentFit="contain" accessibilityIgnoresInvertColors />;
}

/** White fading in and out across its width: the light that sweeps the wash and the logo. */
function LightBand({ opacity }: { opacity: number }) {
  const id = useSvgId('light-band');
  return (
    <Svg width="100%" height="100%" viewBox="0 0 1 1" preserveAspectRatio="none">
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#ffffff" stopOpacity={0} />
          <Stop offset="0.5" stopColor="#ffffff" stopOpacity={opacity} />
          <Stop offset="1" stopColor="#ffffff" stopOpacity={0} />
        </LinearGradient>
      </Defs>
      <Rect width={1} height={1} fill={`url(#${id})`} />
    </Svg>
  );
}

const styles = StyleSheet.create({
  // Over everything on Home, the floating bar included; starts on the wash's palest tone.
  overlay: { zIndex: 100, elevation: 100, backgroundColor: '#f4f5f2' },
  band: { position: 'absolute', left: 0 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
