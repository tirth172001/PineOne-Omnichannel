import { BlurView } from 'expo-blur';
import { Image } from 'expo-image';
import { type ReactNode, useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { useSvgId } from '@/components/shared/hatch';

import { GlassBackground } from './glass-home';

/**
 * The glass trial's launch (merchants with `glassHome`, opening on Home):
 *   1. a long band of lime (a linear gradient) sweeps slowly in at the top left and out at the bottom right, twice (loading);
 *   2. the Pine Labs One logo fades in, still;
 *   3. the splash fades out, the wash comes down from the top of Home, and
 *      Home's header and cards load one after another from the top, as
 *      nelson.co does: fade, glide up 16, sharpen from a blur (GlassReveal).
 * Once per app launch; Home returned to later is simply there.
 */

/** Slow passes of the lime band across the screen before Home loads. */
const SWEEPS = 2;
/** One pass of the band: slow, so a long gradient takes its time to cross. */
const SWEEP_MS = 3600;
/** The band's layer is this many screens big; the band itself is ~1.5 screen-diagonals wide inside it. */
const BAND_LAYER = 4;

const LOGO = require('../../../assets/images/login/pine-labs-one.svg');
// The logo's own proportions (viewBox 75.97 × 26.67), shown 180 wide.
const LOGO_WIDTH = 180;
const LOGO_HEIGHT = Math.round((LOGO_WIDTH * 26.6667) / 75.9706);

/** Home's reveal, 0 (hidden) → 1 (in place): driven by the splash, read by GlassReveal and the wash. */
const intro = { played: false, revealing: false, reveal: new Animated.Value(1) };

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

/**
 * Home's blocks load as nelson.co's page does: one after another from the top,
 * ~0.12s apart, each fading in quickly (~0.25s) while it glides up 16 and
 * sharpens from a blur (~0.75s, easing out). Timings are in ms over the
 * reveal's REVEAL_MS.
 */
const REVEAL_MS = 1600;
const BLOCK_DELAY_MS = 250;
const BLOCK_STEP_MS = 120;
const BLOCK_FADE_MS = 250;
const BLOCK_MOVE_MS = 750;
const AnimatedBlur = Animated.createAnimatedComponent(BlurView);

/** Brings Home's block `index` in (0 = first, the header) as the splash hands over. Static once the launch has played. */
export function GlassReveal({ index, children }: { index: number; children: ReactNode }) {
  const start = (BLOCK_DELAY_MS + index * BLOCK_STEP_MS) / REVEAL_MS;
  const fade = { inputRange: [start, start + BLOCK_FADE_MS / REVEAL_MS], extrapolate: 'clamp' as const };
  const move = { inputRange: [start, start + BLOCK_MOVE_MS / REVEAL_MS], extrapolate: 'clamp' as const, easing: Easing.out(Easing.cubic) };
  // The blur layer only exists while the block is still coming in.
  const [blurring, setBlurring] = useState(() => intro.revealing);
  useEffect(() => {
    if (!blurring) return;
    const id = intro.reveal.addListener(({ value }) => {
      if (value >= start + BLOCK_MOVE_MS / REVEAL_MS) setBlurring(false);
    });
    return () => intro.reveal.removeListener(id);
  }, [blurring, start]);
  return (
    <Animated.View
      style={{
        opacity: intro.reveal.interpolate({ ...fade, outputRange: [0, 1] }),
        transform: [{ translateY: intro.reveal.interpolate({ ...move, outputRange: [16, 0] }) }],
      }}>
      {children}
      {blurring ? (
        // Sharpens as it settles: a blur over the block, fading out.
        <AnimatedBlur
          pointerEvents="none"
          intensity={24}
          tint="light"
          style={[StyleSheet.absoluteFill, styles.revealBlur, { opacity: intro.reveal.interpolate({ ...move, outputRange: [1, 0] }) }]}
        />
      ) : null}
    </Animated.View>
  );
}

/** The page wash behind Home, coming down from the top as the splash hands over. */
export function GlassRevealBackground() {
  const { height } = useWindowDimensions();
  // The wash comes down first, before the blocks under it.
  const range = { inputRange: [0, 0.35], extrapolate: 'clamp' as const, easing: Easing.out(Easing.cubic) };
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
      Animated.parallel([
        Animated.timing(out, { toValue: 0, duration: 450, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        // Linear here: each block brings its own ease through its slice of the reveal.
        Animated.timing(intro.reveal, { toValue: 1, duration: REVEAL_MS, easing: Easing.linear, useNativeDriver: true }),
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
  revealBlur: { borderRadius: 24, overflow: 'hidden' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
