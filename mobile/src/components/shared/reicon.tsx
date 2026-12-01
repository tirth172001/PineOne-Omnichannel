import { SvgXml } from 'react-native-svg';

import { REICONS, type ReiconName } from '@/constants/reicons';

/** A Reicon outline glyph (see constants/reicons.ts), drawn in `color`. Decorative: label the control around it. */
export function Reicon({ name, size = 20, color = '#0a0a0a' }: { name: ReiconName; size?: number; color?: string }) {
  return (
    <SvgXml
      xml={`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none">${REICONS[name]}</svg>`}
      width={size}
      height={size}
      color={color}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    />
  );
}
