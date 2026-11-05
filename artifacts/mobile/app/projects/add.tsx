import * as Haptics from 'expo-haptics';
import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { Platform, Text, View } from 'react-native';
import { KeyboardAwareScrollViewCompat } from '@/components/KeyboardAwareScrollViewCompat';
import {
  ChoiceChips,
  EmptyState,
  LoadingPage,
  Notice,
  PageTitle,
  PrimaryButton,
  SecondaryButton,
  Surface,
  TextField,
} from '@/components/knit-ui';
import type { ProjectStatus } from '@/context/app-data';
import { useAppData } from '@/context/app-data';
import { useColors } from '@/hooks/useColors';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { submitProjectForm } from './project-form';

const statusOptions = [
  { label: 'New', value: 'new' },
  { label: 'In progress', value: 'in_progress' },
  { label: 'On hold', value: 'on_hold' },
  { label: 'Finished', value: 'finished' },
];

export default function AddProjectScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { patterns, yarns, addProject, isReady } = useAppData();
  const [title, setTitle] = useState('');
  const [patternId, setPatternId] = useState('');
  const [yarnId, setYarnId] = useState('');
  const [status, setStatus] = useState<ProjectStatus>('new');
  const [targetFinishDate, setTargetFinishDate] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const save = async () => {
    setError('');
    try {
      const result = submitProjectForm(
        { title, patternId, yarnId, status, targetFinishDate },
        patterns,
        yarns,
        addProject,
      );
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setBusy(true);
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.back();
    } catch {
      setError('The project could not be saved. Please try again.');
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
        eyebrow="NEW WIP"
        title="Start a project"
        subtitle="Give this one a name, then pair its pattern and yarn."
      />

      {patterns.length === 0 || yarns.length === 0 ? (
        <Surface>
          <EmptyState
            icon="link"
            title="Build your library first"
            description="Every project needs a pattern and yarn from your library."
          />
          <View style={{ gap: 9 }}>
            {patterns.length === 0 ? (
              <SecondaryButton
                title="Add a pattern"
                icon="book-open"
                onPress={() => router.push('/patterns/add' as Href)}
                testID="project-add-pattern-first"
              />
            ) : null}
            {yarns.length === 0 ? (
              <SecondaryButton
                title="Add yarn"
                icon="circle"
                onPress={() => router.push('/yarn/add' as Href)}
                testID="project-add-yarn-first"
              />
            ) : null}
          </View>
        </Surface>
      ) : (
        <View style={{ gap: 15 }}>
          <TextField
            label="Project title"
            value={title}
            onChangeText={setTitle}
            placeholder="e.g. Saturday sweater"
            autoCapitalize="sentences"
            testID="project-title"
          />
          <View style={{ gap: 9 }}>
            <Text style={{ color: colors.foreground, fontSize: 13, fontWeight: '600' }}>
              Pattern
            </Text>
            <ChoiceChips
              options={patterns.map((pattern) => ({ label: pattern.title, value: pattern.id }))}
              value={patternId}
              onChange={setPatternId}
              testID="project-pattern"
            />
          </View>
          <View style={{ gap: 9 }}>
            <Text style={{ color: colors.foreground, fontSize: 13, fontWeight: '600' }}>
              Yarn
            </Text>
            <ChoiceChips
              options={yarns.map((yarn) => ({
                label: `${yarn.brand ? `${yarn.brand} · ` : ''}${yarn.name}`,
                value: yarn.id,
              }))}
              value={yarnId}
              onChange={setYarnId}
              testID="project-yarn"
            />
          </View>
          <TextField
            label="Target finish date (optional)"
            value={targetFinishDate}
            onChangeText={setTargetFinishDate}
            placeholder="YYYY-MM-DD"
            autoCapitalize="none"
            keyboardType="numbers-and-punctuation"
            testID="project-target-finish-date"
          />
          <View style={{ gap: 9 }}>
            <Text style={{ color: colors.foreground, fontSize: 13, fontWeight: '600' }}>
              Project status
            </Text>
            <ChoiceChips
              options={statusOptions}
              value={status}
              onChange={(value) => setStatus(value as ProjectStatus)}
              testID="project-status"
            />
          </View>
          {error ? <Notice>{error}</Notice> : null}
          <PrimaryButton
            title="Save project"
            icon="check"
            onPress={() => void save()}
            loading={busy}
            disabled={!title.trim() || !patternId || !yarnId}
            testID="project-save"
          />
        </View>
      )}

      <SecondaryButton title="Cancel" onPress={() => router.back()} testID="project-cancel" />
    </KeyboardAwareScrollViewCompat>
  );
}
