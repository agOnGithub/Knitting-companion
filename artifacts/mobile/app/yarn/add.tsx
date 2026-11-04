import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Platform, Text, View } from 'react-native';
import { KeyboardAwareScrollViewCompat } from '@/components/KeyboardAwareScrollViewCompat';
import {
  ChoiceChips,
  LoadingPage,
  Notice,
  Page,
  PageTitle,
  PrimaryButton,
  SecondaryButton,
  TextField,
} from '@/components/knit-ui';
import { useAppData, type Pattern, type Yarn } from '@/context/app-data';
import { useColors } from '@/hooks/useColors';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { submitYarnForm, type AddYarnInput } from './yarn-form';

const yarnWeights = [
  { label: 'Lace', value: 'Lace' },
  { label: 'Fingering', value: 'Fingering' },
  { label: 'DK', value: 'DK' },
  { label: 'Worsted', value: 'Worsted' },
  { label: 'Bulky', value: 'Bulky' },
  { label: 'Other', value: 'Other' },
];

export default function AddYarnScreen() {
  const { editId: rawEditId } = useLocalSearchParams<{ editId?: string | string[] }>();
  const editId = typeof rawEditId === 'string' ? rawEditId : undefined;
  const { patterns, yarns, addYarn, updateYarn, isReady } = useAppData();

  if (!isReady) return <LoadingPage />;

  const initialYarn = editId ? yarns.find((yarn) => yarn.id === editId) : undefined;
  if (editId && !initialYarn) {
    return (
      <Page>
        <PageTitle
          eyebrow="STASH INVENTORY"
          title="Yarn not found"
          subtitle="This stash entry is no longer available."
        />
        <SecondaryButton title="Return to stash" onPress={() => router.back()} />
      </Page>
    );
  }

  return (
    <YarnForm
      key={initialYarn?.id ?? 'new-yarn'}
      initialYarn={initialYarn}
      patterns={patterns}
      onSave={(details) => {
        if (initialYarn) updateYarn(initialYarn.id, details);
        else addYarn(details);
      }}
    />
  );
}

function YarnForm({
  initialYarn,
  patterns,
  onSave,
}: {
  initialYarn?: Yarn;
  patterns: Pattern[];
  onSave: (details: AddYarnInput) => void;
}) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [brand, setBrand] = useState(initialYarn?.brand ?? '');
  const [name, setName] = useState(initialYarn?.name ?? '');
  const [colourway, setColourway] = useState(initialYarn?.colourway ?? '');
  const [weight, setWeight] = useState(initialYarn?.weight ?? 'DK');
  const [skeinsInput, setSkeinsInput] = useState(String(initialYarn?.skeins ?? 1));
  const [patternId, setPatternId] = useState(initialYarn?.patternId ?? 'none');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const save = async () => {
    setError('');
    try {
      const result = submitYarnForm(
        { brand, name, colourway, weight, skeinsInput, patternId },
        onSave,
      );
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setBusy(true);
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.back();
    } catch {
      setError('Yarn could not be saved. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAwareScrollViewCompat
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{
        paddingHorizontal: 22,
        paddingTop: Platform.OS === 'web' ? Math.max(insets.top + 16, 82) : insets.top + 20,
        paddingBottom: insets.bottom + 32,
        gap: 20,
      }}
      bottomOffset={34}
    >
      <PageTitle
        eyebrow="STASH INVENTORY"
        title={initialYarn ? 'Edit yarn' : 'Add yarn'}
        subtitle={
          initialYarn
            ? 'Update the details saved in your stash.'
            : 'Record the details you will want when choosing a project.'
        }
      />
      <View style={{ gap: 15 }}>
        <TextField
          label="Yarn name"
          value={name}
          onChangeText={setName}
          placeholder="e.g. Merino DK"
          autoCapitalize="words"
          testID="yarn-name"
        />
        <TextField
          label="Brand (optional)"
          value={brand}
          onChangeText={setBrand}
          placeholder="Who made it?"
          autoCapitalize="words"
          testID="yarn-brand"
        />
        <TextField
          label="Colourway"
          value={colourway}
          onChangeText={setColourway}
          placeholder="e.g. Moss Garden"
          autoCapitalize="words"
          testID="yarn-colourway"
        />
        <View style={{ gap: 9 }}>
          <Text style={{ color: colors.foreground, fontSize: 13, fontWeight: '600' }}>Yarn weight</Text>
          <ChoiceChips
            options={yarnWeights}
            value={weight}
            onChange={setWeight}
            testID="yarn-weight"
          />
        </View>
        <TextField
          label="Skeins in your stash"
          value={skeinsInput}
          onChangeText={setSkeinsInput}
          placeholder="1"
          keyboardType="number-pad"
          testID="yarn-skeins"
        />
        {patterns.length > 0 ? (
          <View style={{ gap: 9 }}>
            <Text style={{ color: colors.foreground, fontSize: 13, fontWeight: '600' }}>
              Link to a pattern (optional)
            </Text>
            <ChoiceChips
              options={[
                { label: 'No pattern', value: 'none' },
                ...patterns.map((pattern) => ({ label: pattern.title, value: pattern.id })),
              ]}
              value={patternId}
              onChange={setPatternId}
              testID="yarn-pattern"
            />
          </View>
        ) : null}
        {error ? <Notice>{error}</Notice> : null}
        <PrimaryButton
          title={initialYarn ? 'Save changes' : 'Save yarn'}
          icon="check"
          onPress={() => void save()}
          loading={busy}
          disabled={busy}
          testID="yarn-save"
        />
        <SecondaryButton title="Cancel" onPress={() => router.back()} testID="yarn-cancel" />
      </View>
    </KeyboardAwareScrollViewCompat>
  );
}
