import { BlurView } from 'expo-blur';
import { Image } from 'expo-image';
import { type ReactNode, useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { useSvgId } from '@/components/shared/hatch';

import { GlassBackground } from './glass-home';

/**
 * The glass trial's launch (merchants with `glassHome`, opening on Home):
 *   1. a long band of lime (a linear gradient) sweeps slowly in at the top left and out at the bottom right, once (loading);
 *   2. the Pine Labs One logo fades in, still;
 *   3. the splash fades out and Home loads exactly as nelson.co does: the page comes into
 *      focus from a blur while its blocks fade in and glide up one after another (GlassReveal).
 * Once per app launch; Home returned to later is simply there.
 */

/** Slow passes of the lime band across the screen before Home loads. */
const SWEEPS = 1;
/** One pass of the band: slow, so a long gradient takes its time to cross. */
const SWEEP_MS = 3600;
/** The band's layer is this many screens big; the band itself is ~1.5 screen-diagonals wide inside it. */
const BAND_LAYER = 4;

const LOGO = require('../../../assets/images/login/pine-labs-one.svg');
// The logo's own proportions (viewBox 75.97 × 26.67), shown 180 wide.
const LOGO_WIDTH = 180;
const LOGO_HEIGHT = Math.round((LOGO_WIDTH * 26.6667) / 75.9706);

/** Home's reveal, 0 (hidden) → 1 (in place): driven by the splash, read by GlassReveal and the wash. */
/**
 * Home's load after the splash, on one timeline in ms (0 → LOAD_MS): `reveal`
 * drives opacity and movement (native), `focus` the blur strength (JS: BlurView's
 * intensity isn't a style the native driver can run). Both sit at LOAD_MS
 * once the launch has played.
 */
const LOAD_MS = 1300;
const intro = { played: false, revealing: false, reveal: new Animated.Value(LOAD_MS), focus: new Animated.Value(LOAD_MS) };

/**
 * Whether this mount plays the launch: the first glass Home of the app's
 * life does (and hides Home until the splash hands over); any later one
 * doesn't.
 */
export function useGlassIntro(enabled: boolean) {
  const [playing, setPlaying] = useState(() => {
    if (!enabled || intro.played) return false;
    intro.played = true;
    intro.revealing = true;
    intro.reveal.setValue(0);
    intro.focus.setValue(0);
    return true;
  });
  return {
    playing,
    done: () => {
      intro.revealing = false;
      setPlaying(false);
    },
    reveal: intro.reveal,
  };
}

/*
 * Home loads exactly as nelson.co's page does (measured there):
 * - the page as a whole fades in and comes into focus from an 8px blur, 0–550ms, easing out;
 * - each block fades in over 300ms while gliding up 16px over 700ms (easing out), the next
 *   starting 65ms after, top to bottom;
 * - the last section (Explore products, like nelson's work list) instead fades in and comes
 *   into focus from a 6px blur, 600ms, starting after the blocks, without moving.
 */
const PAGE_MS = 550;
const BLOCK_STEP_MS = 65;
const BLOCK_FADE_MS = 300;
const BLOCK_MOVE_MS = 700;
const SECTION_MS = 600;
// expo-blur's intensity is blur px × 5 on web (intensity 40 = 8px) and close to it on iOS.
const PAGE_BLUR = 40;
const SECTION_BLUR = 30;
/**
 * An ease-out (cubic) from `from` to `to` over `start`…`start + duration` on the timeline, as
 * interpolation keyframes: the native driver can't run an `easing` function inside an
 * interpolation, so the curve is sampled into points instead (12 steps reads as smooth).
 */
function easeOut(start: number, duration: number, from: number, to: number) {
  const steps = 12;
  const inputRange: number[] = [];
  const outputRange: number[] = [];
  for (let step = 0; step <= steps; step += 1) {
    const t = step / steps;
    const eased = 1 - (1 - t) ** 3;
    inputRange.push(start + duration * t);
    outputRange.push(from + (to - from) * eased);
  }
  return { inputRange, outputRange, extrapolate: 'clamp' as const };
}
const AnimatedBlur = Animated.createAnimatedComponent(BlurView);

/** Keeps a blur layer only while Home is still loading. */
function useLoading() {
  const [loading, setLoading] = useState(() => intro.revealing);
  useEffect(() => {
    if (!loading) return;
    const id = intro.focus.addListener(({ value }) => {
      if (value >= LOAD_MS) setLoading(false);
    });
    return () => intro.focus.removeListener(id);
  }, [loading]);
  return loading;
}

/**
 * One of Home's blocks (0 = the header), loading as nelson.co's do: fades in and glides up 16px,
 * 65ms after the block above. `section` loads as nelson's last section: after the blocks, fading
 * in from a 6px blur without moving. Static once the launch has played.
 */
export function GlassReveal({ index, section = false, children }: { index: number; section?: boolean; children: ReactNode }) {
  const loading = useLoading();
  const start = index * BLOCK_STEP_MS;
  if (section) {
    return (
      <Animated.View style={{ opacity: intro.reveal.interpolate(easeOut(start, SECTION_MS, 0, 1)) }}>
        {children}
        {loading ? (
          <AnimatedBlur
            pointerEvents="none"
            tint="default"
            intensity={intro.focus.interpolate(easeOut(start, SECTION_MS, SECTION_BLUR, 0))}
            style={[StyleSheet.absoluteFill, styles.sectionBlur]}
          />
        ) : null}
      </Animated.View>
    );
  }
  return (
    <Animated.View
      style={{
        opacity: intro.reveal.interpolate(easeOut(start, BLOCK_FADE_MS, 0, 1)),
        transform: [{ translateY: intro.reveal.interpolate(easeOut(start, BLOCK_MOVE_MS, 16, 0)) }],
      }}>
      {children}
    </Animated.View>
  );
}

/** The page coming into focus as a whole (nelson's 8px → 0 over 550ms): a blur over all of Home, easing to nothing. */
export function GlassRevealFocus() {
  const loading = useLoading();
  if (!loading) return null;
  return (
    <AnimatedBlur
      pointerEvents="none"
      tint="default"
      intensity={intro.focus.interpolate(easeOut(0, PAGE_MS, PAGE_BLUR, 0))}
      style={StyleSheet.absoluteFill}
    />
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
  const [out] = useState(() => new Animated.Value(1));
  const [touchable, setTouchable] = useState(true);

  useEffect(() => {
    const run = Animated.sequence([
      Animated.parallel([
        // 1. The lime comes in at the top left and leaves at the bottom right, three times…
        // Slow and smooth: a gentle ease in and out over a long pass.
        Animated.sequence(Array.from({ length: SWEEPS }, (_, pass) => Animated.timing(sweep, { toValue: pass + 1, duration: SWEEP_MS, easing: Easing.inOut(Easing.quad), useNativeDriver: true }))),
        Animated.sequence([
          // 2. …while the logo arrives on the first pass (it stays still: the gradient does the loading).
          Animated.delay(600),
          Animated.timing(logo, { toValue: 1, duration: 600, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
        ]),
      ]),
      // Loaded: the wash settles in, as Home has it.
      Animated.timing(settle, { toValue: 1, duration: 500, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
    ]);
    run.start(({ finished }) => {
      if (!finished) return;
      setTouchable(false);
      // 3. Hand over: the splash fades while Home's wash comes down from the top and its cards rise in.
      // The timeline runs in plain ms (linear): each piece brings its own ease through its part of it.
      const load = (value: Animated.Value, native: boolean) => Animated.timing(value, { toValue: LOAD_MS, duration: LOAD_MS, easing: Easing.linear, useNativeDriver: native });
      Animated.parallel([
        Animated.timing(out, { toValue: 0, duration: 300, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        load(intro.reveal, true),
        load(intro.focus, false),
      ]).start(() => onDone());
    });
    return () => run.stop();
  }, [sweep, settle, logo, out, onDone]);

  // The travelling wash: a long, soft diagonal band of lime (a linear gradient, clear on both sides) on a layer
  // BAND_LAYER screens big. Its middle runs from well off the top-left corner to well off the bottom-right, so the
  // band's leading edge, deepest lime and trailing edge each take their time across the screen.
  const half = BAND_LAYER / 2;
  // Starts and ends with even the band's faint tails off screen, so nothing pops in or out.
  const [glowX, glowY] = passes(sweep, SWEEPS, [(-1.2 - half) * width, (-1.2 - half) * height], [(2.2 - half) * width, (2.2 - half) * height]);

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
        </Animated.View>
      </View>
    </Animated.View>
  );
}

/**
 * The band's profile across the diagonal: a bell curve (smoothstep-shaped
 * rise and fall) sampled finely, so it has no ridge in the middle and no line
 * where it starts or ends. Light lime at the tails, deeper towards the
 * middle; opacity eases from 0 to its peak and back.
 */
const BAND_STOPS = (() => {
  const from = 0.22;
  const to = 0.78;
  const samples = 29;
  const light = [0xe8, 0xfb, 0xc9];
  const deep = [0x7c, 0xd1, 0x1a];
  return Array.from({ length: samples }, (_, index) => {
    const offset = from + ((to - from) * index) / (samples - 1);
    // 0 at the edges, 1 in the middle; smootherstep keeps both ends flat (no visible start or end).
    const x = 1 - Math.abs(offset - 0.5) / 0.28;
    const ease = x * x * x * (x * (x * 6 - 15) + 10);
    const mix = (channel: number) => Math.round(light[channel] + (deep[channel] - light[channel]) * ease);
    const color = `#${[0, 1, 2].map((channel) => mix(channel).toString(16).padStart(2, '0')).join('')}`;
    return { offset: Number(offset.toFixed(4)), color, opacity: Number((0.85 * ease).toFixed(3)) };
  });
})();

/** The wash's lime as a long, soft band across the diagonal (see BAND_STOPS). */
function LimeBand() {
  const id = useSvgId('lime-band');
  return (
    <Svg width="100%" height="100%" viewBox="0 0 1 1" preserveAspectRatio="none">
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          {BAND_STOPS.map((stop) => (
            <Stop key={stop.offset} offset={stop.offset} stopColor={stop.color} stopOpacity={stop.opacity} />
          ))}
        </LinearGradient>
      </Defs>
      <Rect width={1} height={1} fill={`url(#${id})`} />
    </Svg>
  );
}

function LogoImage() {
  return <Image source={LOGO} style={{ width: LOGO_WIDTH, height: LOGO_HEIGHT }} contentFit="contain" accessibilityIgnoresInvertColors />;
}

const styles = StyleSheet.create({
  // Over everything on Home, the floating bar included; starts on the wash's palest tone.
  overlay: { zIndex: 100, elevation: 100, backgroundColor: '#f4f5f2' },
  glow: { position: 'absolute', left: 0, top: 0 },
  sectionBlur: { borderRadius: 24, overflow: 'hidden' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
