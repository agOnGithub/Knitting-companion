import { Feather } from '@expo/vector-icons';
import type { ReactNode } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import { useColors } from '@/hooks/useColors';
import type { ProjectStatus } from '@/context/app-data';

export type FeatherName = React.ComponentProps<typeof Feather>['name'];

export function Page({
  children,
  contentStyle,
}: {
  children: ReactNode;
  contentStyle?: StyleProp<ViewStyle>;
}) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={[
        styles.page,
        {
          paddingTop:
            Platform.OS === 'web'
              ? Math.max(insets.top + 16, 82)
              : insets.top + 18,
          paddingBottom:
            Platform.OS === 'web'
              ? Math.max(insets.bottom, 34) + 100
            : insets.bottom + 100,
        },
        contentStyle,
      ]}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      {children}
    </ScrollView>
  );
}

export function PageTitle({
  eyebrow,
  title,
  subtitle,
  action,
}: {
  eyebrow: string;
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  const colors = useColors();
  return (
    <View style={styles.titleRow}>
      <View style={styles.titleCopy}>
        <Text style={[styles.eyebrow, { color: colors.primary }]}>{eyebrow}</Text>
        <Text style={[styles.pageTitle, { color: colors.foreground }]}>{title}</Text>
        {subtitle ? (
          <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {action}
    </View>
  );
}

export function Surface({
  children,
  style,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const colors = useColors();
  return (
    <View
      style={[
        styles.surface,
        {
          backgroundColor: colors.card,
          borderColor: colors.border,
          borderRadius: colors.radius + 12,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function PrimaryButton({
  title,
  onPress,
  icon,
  disabled = false,
  loading = false,
  testID,
}: {
  title: string;
  onPress: () => void;
  icon?: FeatherName;
  disabled?: boolean;
  loading?: boolean;
  testID?: string;
}) {
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: disabled || loading }}
      disabled={disabled || loading}
      onPress={onPress}
      testID={testID}
      style={({ pressed }) => [
        styles.primaryButton,
        {
          backgroundColor: colors.primary,
          borderRadius: colors.radius + 10,
          opacity: disabled || loading ? 0.52 : pressed ? 0.84 : 1,
        },
      ]}
    >
      {loading ? (
        <ActivityIndicator color={colors.primaryForeground} />
      ) : (
        <>
          {icon ? <Feather name={icon} size={17} color={colors.primaryForeground} /> : null}
          <Text style={[styles.primaryButtonText, { color: colors.primaryForeground }]}>
            {title}
          </Text>
        </>
      )}
    </Pressable>
  );
}

export function SecondaryButton({
  title,
  onPress,
  icon,
  testID,
  destructive = false,
}: {
  title: string;
  onPress: () => void;
  icon?: FeatherName;
  testID?: string;
  destructive?: boolean;
}) {
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      testID={testID}
      style={({ pressed }) => [
        styles.secondaryButton,
        {
          backgroundColor: colors.secondary,
          borderColor: destructive ? colors.destructive : colors.border,
          borderRadius: colors.radius + 10,
          opacity: pressed ? 0.78 : 1,
        },
      ]}
    >
      {icon ? (
        <Feather
          name={icon}
          size={17}
          color={destructive ? colors.destructive : colors.foreground}
        />
      ) : null}
      <Text
        style={[
          styles.secondaryButtonText,
          { color: destructive ? colors.destructive : colors.foreground },
        ]}
      >
        {title}
      </Text>
    </Pressable>
  );
}

export function IconButton({
  icon,
  onPress,
  label,
  destructive = false,
  testID,
}: {
  icon: FeatherName;
  onPress: () => void;
  label: string;
  destructive?: boolean;
  testID?: string;
}) {
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      testID={testID}
      hitSlop={8}
      style={({ pressed }) => [
        styles.iconButton,
        {
          borderColor: colors.border,
          opacity: pressed ? 0.62 : 1,
        },
      ]}
    >
      <Feather
        name={icon}
        size={18}
        color={destructive ? colors.destructive : colors.foreground}
      />
    </Pressable>
  );
}

export function TextField({
  label,
  error,
  multiline = false,
  ...props
}: TextInputProps & { label: string; error?: string }) {
  const colors = useColors();
  return (
    <View style={styles.field}>
      <Text style={[styles.fieldLabel, { color: colors.foreground }]}>{label}</Text>
      <TextInput
        {...props}
        multiline={multiline}
        placeholderTextColor={colors.mutedForeground}
        selectionColor={colors.primary}
        style={[
          styles.input,
          {
            backgroundColor: colors.input,
            borderColor: error ? colors.destructive : colors.border,
            borderRadius: colors.radius + 6,
            color: colors.foreground,
            minHeight: multiline ? 104 : 52,
            textAlignVertical: multiline ? 'top' : 'center',
          },
          props.style,
        ]}
      />
      {error ? (
        <Text style={[styles.errorText, { color: colors.destructive }]}>{error}</Text>
      ) : null}
    </View>
  );
}

export function ChoiceChips({
  options,
  value,
  onChange,
  testID,
}: {
  options: { label: string; value: string }[];
  value: string;
  onChange: (value: string) => void;
  testID?: string;
}) {
  const colors = useColors();
  return (
    <View style={styles.chips}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected }}
            key={option.value}
            onPress={() => onChange(option.value)}
            testID={testID ? `${testID}-${option.value}` : undefined}
            style={({ pressed }) => [
              styles.chip,
              {
                backgroundColor: selected ? colors.primary : colors.card,
                borderColor: selected ? colors.primary : colors.border,
                borderRadius: 999,
                opacity: pressed ? 0.76 : 1,
              },
            ]}
          >
            <Text
              style={[
                styles.chipText,
                { color: selected ? colors.primaryForeground : colors.foreground },
              ]}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function SectionHeading({
  title,
  action,
}: {
  title: string;
  action?: ReactNode;
}) {
  const colors = useColors();
  return (
    <View style={styles.sectionHeading}>
      <Text style={[styles.sectionTitle, { color: colors.foreground }]}>{title}</Text>
      {action}
    </View>
  );
}

export function EmptyState({
  icon,
  title,
  description,
}: {
  icon: FeatherName;
  title: string;
  description: string;
}) {
  const colors = useColors();
  return (
    <View style={styles.empty}>
      <View
        style={[
          styles.emptyIcon,
          { backgroundColor: colors.accent, borderRadius: colors.radius + 10 },
        ]}
      >
        <Feather name={icon} size={23} color={colors.primary} />
      </View>
      <Text style={[styles.emptyTitle, { color: colors.foreground }]}>{title}</Text>
      <Text style={[styles.emptyDescription, { color: colors.mutedForeground }]}>
        {description}
      </Text>
    </View>
  );
}

export function Notice({ children }: { children: ReactNode }) {
  const colors = useColors();
  return (
    <View
      accessibilityRole="alert"
      style={[
        styles.notice,
        {
          backgroundColor: colors.warningSurface,
          borderColor: colors.warning,
          borderRadius: colors.radius + 4,
        },
      ]}
    >
      <Feather name="alert-circle" size={17} color={colors.warning} />
      <Text style={[styles.noticeText, { color: colors.foreground }]}>{children}</Text>
    </View>
  );
}

const statusLabels: Record<ProjectStatus, string> = {
  new: 'New',
  in_progress: 'In progress',
  on_hold: 'On hold',
  finished: 'Finished',
};

export function StatusBadge({ status }: { status: ProjectStatus }) {
  const colors = useColors();
  const tone =
    status === 'finished'
      ? { background: colors.successSurface, foreground: colors.success }
      : status === 'on_hold'
        ? { background: colors.warningSurface, foreground: colors.warning }
        : status === 'in_progress'
          ? { background: colors.accent, foreground: colors.primary }
          : { background: colors.secondary, foreground: colors.mutedForeground };
  return (
    <View style={[styles.statusBadge, { backgroundColor: tone.background }]}>
      <Text style={[styles.statusText, { color: tone.foreground }]}>
        {statusLabels[status]}
      </Text>
    </View>
  );
}

export function LoadingPage() {
  const colors = useColors();
  return (
    <View style={[styles.loading, { backgroundColor: colors.background }]}>
      <ActivityIndicator color={colors.primary} />
      <Text style={{ color: colors.mutedForeground, marginTop: 12 }}>Loading your library</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { paddingHorizontal: 20, gap: 20 },
  titleRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  titleCopy: { flex: 1, gap: 5 },
  eyebrow: { fontSize: 11, fontWeight: '700', letterSpacing: 1.5 },
  pageTitle: { fontSize: 30, fontWeight: '700', letterSpacing: -0.8 },
  subtitle: { fontSize: 14, lineHeight: 20, maxWidth: 310 },
  surface: { borderWidth: 1, padding: 16, gap: 12 },
  primaryButton: {
    minHeight: 52,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 9,
    paddingHorizontal: 18,
  },
  primaryButtonText: { fontSize: 15, fontWeight: '700' },
  secondaryButton: {
    minHeight: 50,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 9,
    paddingHorizontal: 16,
    borderWidth: 1,
  },
  secondaryButtonText: { fontSize: 14, fontWeight: '600' },
  iconButton: {
    width: 40,
    height: 40,
    borderWidth: 1,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  field: { gap: 8 },
  fieldLabel: { fontSize: 13, fontWeight: '600' },
  input: {
    borderWidth: 1,
    paddingHorizontal: 15,
    paddingVertical: 13,
    fontSize: 15,
    lineHeight: 21,
  },
  errorText: { fontSize: 12, lineHeight: 17 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minHeight: 37, paddingHorizontal: 14, borderWidth: 1, justifyContent: 'center' },
  chipText: { fontSize: 13, fontWeight: '600' },
  sectionHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  sectionTitle: { fontSize: 18, fontWeight: '700', letterSpacing: -0.25 },
  empty: { alignItems: 'center', paddingVertical: 22, paddingHorizontal: 14, gap: 8 },
  emptyIcon: { width: 54, height: 54, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  emptyTitle: { fontSize: 16, fontWeight: '700', textAlign: 'center' },
  emptyDescription: { fontSize: 13, lineHeight: 19, textAlign: 'center', maxWidth: 275 },
  notice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 9,
    padding: 12,
    borderWidth: 1,
  },
  noticeText: { flex: 1, fontSize: 12, lineHeight: 18 },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999 },
  statusText: { fontSize: 11, fontWeight: '700' },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
