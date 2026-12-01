import MaskedView from '@react-native-masked-view/masked-view';
import { Image } from 'expo-image';
import { type ReactNode, useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Defs, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';

import { useSvgId } from '@/components/shared/hatch';

import { GlassBackground } from './glass-home';

/**
 * The glass trial's launch (merchants with `glassHome`, opening on Home):
 *   1. the lime comes in at the top left and leaves at the bottom right, three times (loading);
 *   2. the Pine Labs One logo comes in and a shimmer runs over its letters, three times;
 *   3. the splash fades out, the wash comes down from the top of Home, and
 *      Home's header and cards rise in one after another (GlassReveal).
 * Once per app launch; Home returned to later is simply there.
 */

/** How many times the light passes over the wash, and the shimmer over the logo, before Home loads. */
const SWEEPS = 3;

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
        Animated.sequence(Array.from({ length: SWEEPS }, (_, pass) => step(sweep, pass + 1, 1300))),
        Animated.sequence([
          // 2. …while the logo arrives on the first pass and shimmers, a beat apart.
          Animated.delay(500),
          Animated.timing(logo, { toValue: 1, duration: 450, easing: Easing.out(Easing.back(1.4)), useNativeDriver: true }),
          ...Array.from({ length: SWEEPS }, (_, pass) => Animated.sequence([step(shine, pass + 1, 800), Animated.delay(300)])),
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

  // The travelling wash: a lime glow larger than the screen, from off the top-left corner to off the bottom-right.
  const glow = Math.max(width, height) * 1.3;
  const [glowX, glowY] = passes(sweep, SWEEPS, [-glow * 0.75, -glow * 0.75], [width - glow * 0.25, height - glow * 0.25]);
  const glowFade = sweep.interpolate({
    inputRange: Array.from({ length: SWEEPS }, (_, pass) => [pass, pass + 0.3, pass + 0.7, pass + 1]).flat().map((value, index) => value + (index % 4 === 0 && index ? 0.0001 : 0)),
    outputRange: Array.from({ length: SWEEPS }, () => [0, 1, 1, 0]).flat(),
    extrapolate: 'clamp',
  });
  const [shineX] = passes(shine, SWEEPS, [-LOGO_WIDTH * 0.5], [LOGO_WIDTH * 1.05]);

  return (
    <Animated.View pointerEvents={touchable ? 'auto' : 'none'} style={[StyleSheet.absoluteFill, styles.overlay, { opacity: out }]} accessibilityLabel="Pine Labs One">
      <Animated.View
        pointerEvents="none"
        style={[styles.glow, { width: glow, height: glow, opacity: glowFade, transform: [{ translateX: glowX }, { translateY: glowY }] }]}>
        <LimeGlow />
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

/** The wash's lime as a soft round glow (Home's deepest lime at its heart, fading out). */
function LimeGlow() {
  const id = useSvgId('lime-glow-sweep');
  return (
    <Svg width="100%" height="100%" viewBox="0 0 1 1">
      <Defs>
        <RadialGradient id={id} cx="0.5" cy="0.5" r="0.5">
          <Stop offset="0" stopColor="#6cc400" stopOpacity={0.95} />
          <Stop offset="0.35" stopColor="#b8f24c" stopOpacity={0.75} />
          <Stop offset="0.7" stopColor="#e0f3c8" stopOpacity={0.4} />
          <Stop offset="1" stopColor="#f4f5f2" stopOpacity={0} />
        </RadialGradient>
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
