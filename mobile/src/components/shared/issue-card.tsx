import { StyleSheet, View } from 'react-native';
import { Icon, Text, useTheme } from 'react-native-paper';

import { Shape } from '@/constants/shape';
import { Fonts } from '@/constants/theme';

/**
 * What went wrong and what to do: the first card on a rejected settlement or a
 * failed payment. Laid out like the Help card (tile → text), with a red warning
 * tile, a small red label, the reason, the explanation, then numbered steps.
 */
export function IssueCard({ label, title, body, steps }: { label: string; title: string; body: string; steps: string[] }) {
  const theme = useTheme();
  const muted = { color: theme.colors.onSurfaceVariant };
  return (
    <View style={[styles.card, { backgroundColor: theme.colors.surface }]} accessibilityRole="summary">
      <View style={[styles.icon, { backgroundColor: theme.colors.errorContainer }]}>
        <Icon source="warning-circle" size={16} color={theme.colors.error} />
      </View>
      <View style={styles.text}>
        <Text style={[styles.label, { color: theme.colors.error }]}>{label}</Text>
        <Text style={[styles.title, { color: theme.colors.onSurface }]}>{title}</Text>
        <Text style={[styles.body, muted]}>{body}</Text>
      </View>
      {steps.length ? (
        <View style={[styles.steps, { borderTopColor: theme.colors.outlineVariant }]}>
          <Text style={[styles.title, { color: theme.colors.onSurface }]}>What to do</Text>
          {steps.map((step, i) => (
            <View key={step} style={styles.step}>
              <Text style={[styles.body, styles.num, muted]}>{i + 1}.</Text>
              <Text style={[styles.body, styles.flex, muted]}>{step}</Text>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: Shape.max, padding: 12, gap: 12 },
  icon: { width: 32, height: 32, borderRadius: Shape.small, alignItems: 'center', justifyContent: 'center' },
  text: { gap: 4 },
  label: { fontFamily: Fonts.medium, fontSize: 12, lineHeight: 16 },
  title: { fontFamily: Fonts.medium, fontSize: 14, lineHeight: 20 },
  body: { fontFamily: Fonts.regular, fontSize: 14, lineHeight: 20 },
  steps: { gap: 4, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth },
  step: { flexDirection: 'row', gap: 6 },
  num: { width: 16 },
  flex: { flex: 1 },
});
