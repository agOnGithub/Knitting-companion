import { useState } from 'react';
import { router, useLocalSearchParams, type Href } from 'expo-router';
import { Platform, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { KeyboardAwareScrollViewCompat } from '@/components/KeyboardAwareScrollViewCompat';
import {
  ChoiceChips,
  IconButton,
  LoadingPage,
  Notice,
  Page,
  PageTitle,
  PrimaryButton,
  SecondaryButton,
  StatusBadge,
  Surface,
  TextField,
} from '@/components/knit-ui';
import type { ProjectStatus } from '@/context/app-data';
import { useAppData } from '@/context/app-data';
import { useColors } from '@/hooks/useColors';
import { updateProjectForm } from './project-form';

const statusOptions = [
  { label: 'New', value: 'new' },
  { label: 'In progress', value: 'in_progress' },
  { label: 'On hold', value: 'on_hold' },
  { label: 'Finished', value: 'finished' },
];

export default function ProjectDetailScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { projects, patterns, yarns, updateProject, isReady } = useAppData();
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editPatternId, setEditPatternId] = useState('');
  const [editYarnId, setEditYarnId] = useState('');
  const [editError, setEditError] = useState('');
  if (!isReady) return <LoadingPage />;
  const project = projects.find((item) => item.id === id);
  if (!project) {
    return (
      <Page>
        <PageTitle eyebrow="PROJECT" title="Project not found" />
        <SecondaryButton title="Back to projects" onPress={() => router.replace('/projects' as Href)} />
      </Page>
    );
  }

  const pattern = patterns.find((item) => item.id === project.patternId);
  const yarn = yarns.find((item) => item.id === project.yarnId);

  const beginEditing = () => {
    setEditTitle(project.title);
    setEditPatternId(project.patternId ?? '');
    setEditYarnId(project.yarnId ?? '');
    setEditError('');
    setIsEditing(true);
  };

  const cancelEditing = () => {
    setEditError('');
    setIsEditing(false);
  };

  const saveEditing = () => {
    const result = updateProjectForm(
      { title: editTitle, patternId: editPatternId, yarnId: editYarnId },
      patterns,
      yarns,
      (changes) => updateProject(project.id, changes),
    );
    if (!result.ok) {
      setEditError(result.error);
      return;
    }
    setEditError('');
    setIsEditing(false);
  };

  if (isEditing) {
    return (
      <KeyboardAwareScrollViewCompat
        style={{ flex: 1, backgroundColor: colors.background }}
        contentContainerStyle={{
          paddingHorizontal: 22,
          paddingTop:
            Platform.OS === 'web'
              ? Math.max(insets.top + 16, 82)
              : insets.top + 20,
          paddingBottom:
            Platform.OS === 'web'
              ? Math.max(insets.bottom, 34) + 32
              : insets.bottom + 32,
          gap: 20,
        }}
        bottomOffset={34}
        keyboardShouldPersistTaps="handled"
      >
        <PageTitle
          eyebrow="PROJECT DETAILS"
          title="Edit project"
          subtitle="Change its title, pattern, or yarn."
        />

        <View style={{ gap: 16 }}>
          <TextField
            label="Project title"
            value={editTitle}
            onChangeText={setEditTitle}
            placeholder="e.g. Saturday sweater"
            autoCapitalize="sentences"
            testID="project-edit-title"
          />

          <View style={{ gap: 9 }}>
            <Text style={{ color: colors.foreground, fontSize: 13, fontWeight: '600' }}>
              Pattern
            </Text>
            {patterns.length > 0 ? (
              <ChoiceChips
                options={patterns.map((item) => ({ label: item.title, value: item.id }))}
                value={editPatternId}
                onChange={setEditPatternId}
                testID="project-edit-pattern"
              />
            ) : (
              <Notice>Add a pattern to your library before saving this project.</Notice>
            )}
          </View>

          <View style={{ gap: 9 }}>
            <Text style={{ color: colors.foreground, fontSize: 13, fontWeight: '600' }}>
              Yarn
            </Text>
            {yarns.length > 0 ? (
              <ChoiceChips
                options={yarns.map((item) => ({
                  label: `${item.brand ? `${item.brand} · ` : ''}${item.name}`,
                  value: item.id,
                }))}
                value={editYarnId}
                onChange={setEditYarnId}
                testID="project-edit-yarn"
              />
            ) : (
              <Notice>Add yarn to your inventory before saving this project.</Notice>
            )}
          </View>

          {editError ? <Notice>{editError}</Notice> : null}
          <PrimaryButton
            title="Save changes"
            icon="check"
            onPress={saveEditing}
            testID="project-edit-save"
          />
          <SecondaryButton
            title="Cancel"
            icon="x"
            onPress={cancelEditing}
            testID="project-edit-cancel"
          />
        </View>
      </KeyboardAwareScrollViewCompat>
    );
  }

  return (
    <Page>
      <PageTitle
        eyebrow="PROJECT DETAILS"
        title={project.title}
        subtitle="Update its status as the work takes shape."
        action={
          <IconButton
            icon="edit"
            label="Edit project details"
            onPress={beginEditing}
            testID="project-edit"
          />
        }
      />
      <Surface style={{ gap: 12 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={{ color: colors.mutedForeground, fontSize: 12, fontWeight: '700', letterSpacing: 1 }}>
            CURRENT STAGE
          </Text>
          <StatusBadge status={project.status} />
        </View>
        <ChoiceChips
          options={statusOptions}
          value={project.status}
          onChange={(value) => updateProject(project.id, { status: value as ProjectStatus })}
          testID="project-detail-status"
        />
      </Surface>
      <Surface style={{ gap: 14 }}>
        <View style={{ gap: 5 }}>
          <Text style={{ color: colors.mutedForeground, fontSize: 11, fontWeight: '700', letterSpacing: 1 }}>
            PATTERN
          </Text>
          <Text style={{ color: colors.foreground, fontSize: 16, fontWeight: '700' }}>
            {pattern?.title ?? 'No pattern linked'}
          </Text>
          {pattern?.designer ? (
            <Text style={{ color: colors.mutedForeground, fontSize: 13 }}>{pattern.designer}</Text>
          ) : null}
        </View>
        <View style={{ height: 1, backgroundColor: colors.border }} />
        <View style={{ gap: 5 }}>
          <Text style={{ color: colors.mutedForeground, fontSize: 11, fontWeight: '700', letterSpacing: 1 }}>
            YARN
          </Text>
          <Text style={{ color: colors.foreground, fontSize: 16, fontWeight: '700' }}>
            {yarn ? [yarn.brand, yarn.name].filter(Boolean).join(' · ') : 'No yarn linked'}
          </Text>
          {yarn ? (
            <Text style={{ color: colors.mutedForeground, fontSize: 13 }}>
              {yarn.colourway || 'Colourway not added'} · {yarn.weight} · {yarn.skeins} {yarn.skeins === 1 ? 'skein' : 'skeins'}
            </Text>
          ) : null}
        </View>
      </Surface>
      <SecondaryButton title="Back to projects" icon="arrow-left" onPress={() => router.back()} />
    </Page>
  );
}
