import MaskedView from '@react-native-masked-view/masked-view';
import { Image } from 'expo-image';
import { type ReactNode, useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { useSvgId } from '@/components/shared/hatch';

import { GlassBackground } from './glass-home';

/**
 * The glass trial's launch (merchants with `glassHome`, opening on Home):
 *   1. a long band of lime (a linear gradient) sweeps slowly in at the top left and out at the bottom right, twice (loading);
 *   2. the Pine Labs One logo comes in and a shimmer runs over its letters, three times;
 *   3. the splash fades out, the wash comes down from the top of Home, and
 *      Home's header and cards rise in one after another (GlassReveal).
 * Once per app launch; Home returned to later is simply there.
 */

/** Slow passes of the lime band across the screen, and shimmers over the logo, before Home loads. */
const SWEEPS = 2;
const SHINES = 3;
/** One pass of the band: slow, so a long gradient takes its time to cross. */
const SWEEP_MS = 3200;
/** The band's layer is this many screens big; the band itself is ~1.5 screen-diagonals wide inside it. */
const BAND_LAYER = 4;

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

/**
 * Repeats a 0→1 pass `times` times on one value running 0→times: each pass
 * maps its own stretch (p…p+1) to `from`…`to`. Plain timings, not
 * Animated.loop, so the whole sequence reliably finishes on every platform.
 */
function passes(value: Animated.Value, times: number, from: number[], to: number[]) {
  const input: number[] = [];
  const output: number[][] = from.map(() => []);
  for (let pass = 0; pass < times; pass += 1) {
    const edge = pass === 0 ? pass : pass + 0.0001;
    input.push(edge, pass + 1);
    from.forEach((start, index) => output[index].push(start, to[index]));
  }
  return output.map((outputRange) => value.interpolate({ inputRange: input, outputRange, extrapolate: 'clamp' }));
}

/** The launch overlay itself; calls `onDone` once Home has taken over. */
export function GlassSplash({ onDone }: { onDone: () => void }) {
  const { width, height } = useWindowDimensions();
  const [sweep] = useState(() => new Animated.Value(0));
  const [settle] = useState(() => new Animated.Value(0));
  const [logo] = useState(() => new Animated.Value(0));
  const [shine] = useState(() => new Animated.Value(0));
  const [out] = useState(() => new Animated.Value(1));
  const [touchable, setTouchable] = useState(true);

  useEffect(() => {
    const ease = Easing.inOut(Easing.sin);
    const step = (value: Animated.Value, toValue: number, duration: number) => Animated.timing(value, { toValue, duration, easing: ease, useNativeDriver: true });
    const run = Animated.sequence([
      Animated.parallel([
        // 1. The lime comes in at the top left and leaves at the bottom right, three times…
        // Slow and smooth: a gentle ease in and out over a long pass.
        Animated.sequence(Array.from({ length: SWEEPS }, (_, pass) => Animated.timing(sweep, { toValue: pass + 1, duration: SWEEP_MS, easing: Easing.inOut(Easing.quad), useNativeDriver: true }))),
        Animated.sequence([
          // 2. …while the logo arrives on the first pass and shimmers, a beat apart.
          Animated.delay(600),
          Animated.timing(logo, { toValue: 1, duration: 450, easing: Easing.out(Easing.back(1.4)), useNativeDriver: true }),
          ...Array.from({ length: SHINES }, (_, pass) => Animated.sequence([step(shine, pass + 1, 1000), Animated.delay(800)])),
        ]),
      ]),
      // Loaded: the wash settles in, as Home has it.
      Animated.timing(settle, { toValue: 1, duration: 500, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
    ]);
    run.start(({ finished }) => {
      if (!finished) return;
      setTouchable(false);
      // 3. Hand over: the splash fades while Home's wash comes down from the top and its cards rise in.
      Animated.parallel([
        Animated.timing(out, { toValue: 0, duration: 450, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        Animated.timing(intro.reveal, { toValue: 1, duration: 1300, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      ]).start(() => onDone());
    });
    return () => run.stop();
  }, [sweep, settle, logo, shine, out, onDone]);

  // The travelling wash: a long, soft diagonal band of lime (a linear gradient, clear on both sides) on a layer
  // BAND_LAYER screens big. Its middle runs from well off the top-left corner to well off the bottom-right, so the
  // band's leading edge, deepest lime and trailing edge each take their time across the screen.
  const half = BAND_LAYER / 2;
  const [glowX, glowY] = passes(sweep, SWEEPS, [(-0.75 - half) * width, (-0.75 - half) * height], [(1.75 - half) * width, (1.75 - half) * height]);
  const [shineX] = passes(shine, SHINES, [-LOGO_WIDTH * 0.5], [LOGO_WIDTH * 1.05]);

  return (
    <Animated.View pointerEvents={touchable ? 'auto' : 'none'} style={[StyleSheet.absoluteFill, styles.overlay, { opacity: out }]} accessibilityLabel="Pine Labs One">
      <Animated.View pointerEvents="none" style={[styles.glow, { width: width * BAND_LAYER, height: height * BAND_LAYER, transform: [{ translateX: glowX }, { translateY: glowY }] }]}>
        <LimeBand />
      </Animated.View>
      {/* Loaded: Home's own wash. */}
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: settle }]}>
        <GlassBackground />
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
                transform: [{ translateX: shineX }, { rotate: '18deg' }],
              }}>
              <LightBand opacity={0.95} />
            </Animated.View>
          </MaskedView>
        </Animated.View>
      </View>
    </Animated.View>
  );
}

/** The wash's lime as a band across the diagonal: clear, lime, deepest lime in the middle, lime, clear. */
function LimeBand() {
  const id = useSvgId('lime-band');
  return (
    <Svg width="100%" height="100%" viewBox="0 0 1 1" preserveAspectRatio="none">
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          {/* A long fade on both sides: 0.31 → 0.69 of the layer's diagonal is ~1.5 screen-diagonals. */}
          <Stop offset="0.31" stopColor="#e8fbc9" stopOpacity={0} />
          <Stop offset="0.4" stopColor="#c9f27a" stopOpacity={0.55} />
          <Stop offset="0.5" stopColor="#7cd11a" stopOpacity={0.85} />
          <Stop offset="0.6" stopColor="#c9f27a" stopOpacity={0.55} />
          <Stop offset="0.69" stopColor="#e8fbc9" stopOpacity={0} />
        </LinearGradient>
      </Defs>
      <Rect width={1} height={1} fill={`url(#${id})`} />
    </Svg>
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
  glow: { position: 'absolute', left: 0, top: 0 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
