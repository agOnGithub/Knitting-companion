import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useState } from 'react';
import { Platform, Text, View } from 'react-native';
import { KeyboardAwareScrollViewCompat } from '@/components/KeyboardAwareScrollViewCompat';
import {
  ChoiceChips,
  LoadingPage,
  Notice,
  PageTitle,
  PrimaryButton,
  SecondaryButton,
  TextField,
} from '@/components/knit-ui';
import { useAppData } from '@/context/app-data';
import { useColors } from '@/hooks/useColors';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const yarnWeights = [
  { label: 'Lace', value: 'Lace' },
  { label: 'Fingering', value: 'Fingering' },
  { label: 'DK', value: 'DK' },
  { label: 'Worsted', value: 'Worsted' },
  { label: 'Bulky', value: 'Bulky' },
  { label: 'Other', value: 'Other' },
];

export default function AddYarnScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { patterns, addYarn, isReady } = useAppData();
  const [brand, setBrand] = useState('');
  const [name, setName] = useState('');
  const [colourway, setColourway] = useState('');
  const [weight, setWeight] = useState('DK');
  const [skeinsInput, setSkeinsInput] = useState('1');
  const [patternId, setPatternId] = useState('none');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const save = async () => {
    setError('');
    const skeins = Number.parseInt(skeinsInput, 10);
    if (!name.trim()) {
      setError('Add a yarn name or base type.');
      return;
    }
    if (!Number.isInteger(skeins) || skeins < 1) {
      setError('Enter at least one skein.');
      return;
    }
    setBusy(true);
    try {
      addYarn({
        brand: brand.trim(),
        name: name.trim(),
        colourway: colourway.trim(),
        weight,
        skeins,
        patternId: patternId === 'none' ? null : patternId,
      });
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.back();
    } catch {
      setError('Yarn could not be saved. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  if (!isReady) return <LoadingPage />;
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
        title="Add yarn"
        subtitle="Record the details you will want when choosing a project."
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
          title="Save yarn"
          icon="check"
          onPress={() => void save()}
          loading={busy}
          disabled={!name.trim() || !skeinsInput.trim()}
          testID="yarn-save"
        />
        <SecondaryButton title="Cancel" onPress={() => router.back()} testID="yarn-cancel" />
      </View>
    </KeyboardAwareScrollViewCompat>
  );
}
