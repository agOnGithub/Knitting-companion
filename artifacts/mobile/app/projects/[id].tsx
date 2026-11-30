import { useState } from 'react';
import { router, useLocalSearchParams, type Href } from 'expo-router';
import { Alert, Platform, Text, View } from 'react-native';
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
  SectionHeading,
  SecondaryButton,
  StatusBadge,
  Surface,
  TextField,
} from '@/components/knit-ui';
import type { ProjectStatus } from '@/context/app-data';
import { useAppData } from '@/context/app-data';
import { useColors } from '@/hooks/useColors';
import {
  formatProjectDate,
  milestoneFormError,
  updateProjectForm,
} from './project-form';

function localToday(): string {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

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
  const {
    projects,
    patterns,
    yarns,
    updateProject,
    addProjectMilestone,
    updateProjectMilestone,
    deleteProjectMilestone,
    deleteProject,
    isReady,
  } = useAppData();
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editPatternId, setEditPatternId] = useState('');
  const [editYarnId, setEditYarnId] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [editTargetFinishDate, setEditTargetFinishDate] = useState('');
  const [editError, setEditError] = useState('');
  const [milestoneTitle, setMilestoneTitle] = useState('');
  const [milestoneDate, setMilestoneDate] = useState<string>(localToday);
  const [milestoneError, setMilestoneError] = useState('');
  const [editingMilestoneId, setEditingMilestoneId] = useState<string | null>(null);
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
  const milestones = [...project.milestones].sort((left, right) =>
    left.date.localeCompare(right.date),
  );
  const contentContainerStyle = {
    paddingHorizontal: 22,
    paddingTop:
      Platform.OS === 'web' ? Math.max(insets.top + 16, 82) : insets.top + 20,
    paddingBottom:
      Platform.OS === 'web'
        ? Math.max(insets.bottom, 34) + 32
        : insets.bottom + 32,
    gap: 20,
  };

  const beginEditing = () => {
    setEditTitle(project.title);
    setEditPatternId(project.patternId ?? '');
    setEditYarnId(project.yarnId ?? '');
    setEditNotes(project.notes);
    setEditTargetFinishDate(project.targetFinishDate ?? '');
    setEditError('');
    setIsEditing(true);
  };

  const cancelEditing = () => {
    setEditError('');
    setIsEditing(false);
  };

  const saveEditing = () => {
    const result = updateProjectForm(
      {
        title: editTitle,
        patternId: editPatternId,
        yarnId: editYarnId,
        notes: editNotes,
        targetFinishDate: editTargetFinishDate,
      },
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

  const resetMilestoneForm = () => {
    setEditingMilestoneId(null);
    setMilestoneTitle('');
    setMilestoneDate(localToday());
    setMilestoneError('');
  };

  const beginEditingMilestone = (milestoneId: string) => {
    const milestone = project.milestones.find((item) => item.id === milestoneId);
    if (!milestone) return;
    setEditingMilestoneId(milestone.id);
    setMilestoneTitle(milestone.title);
    setMilestoneDate(milestone.date);
    setMilestoneError('');
  };

  const saveMilestone = () => {
    const error = milestoneFormError(milestoneTitle, milestoneDate);
    if (error) {
      setMilestoneError(error);
      return;
    }
    const changes = {
      title: milestoneTitle.trim(),
      date: milestoneDate.trim(),
    };
    if (editingMilestoneId) {
      updateProjectMilestone(project.id, editingMilestoneId, changes);
    } else {
      addProjectMilestone(project.id, changes);
    }
    resetMilestoneForm();
  };

  const confirmDeleteMilestone = (milestoneId: string, title: string) => {
    const removeMilestone = () => {
      deleteProjectMilestone(project.id, milestoneId);
      if (editingMilestoneId === milestoneId) resetMilestoneForm();
    };
    const message = `Remove "${title}" from this project? This cannot be undone.`;
    if (Platform.OS === 'web') {
      if (globalThis.confirm(message)) removeMilestone();
      return;
    }
    Alert.alert('Remove milestone?', message, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: removeMilestone },
    ]);
  };

  const confirmDelete = () => {
    Alert.alert(
      'Delete this project?',
      'The project will be removed. Its pattern and yarn will stay in your libraries.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete project',
          style: 'destructive',
          onPress: () => {
            deleteProject(project.id);
            router.replace('/projects' as Href);
          },
        },
      ],
    );
  };

  if (isEditing) {
    return (
      <KeyboardAwareScrollViewCompat
        style={{ flex: 1, backgroundColor: colors.background }}
        contentContainerStyle={contentContainerStyle}
        bottomOffset={34}
        keyboardShouldPersistTaps="handled"
      >
        <PageTitle
          eyebrow="PROJECT DETAILS"
          title="Edit project"
          subtitle="Update the details or set a target finish date."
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

          <TextField
            label="Project notes"
            value={editNotes}
            onChangeText={setEditNotes}
            placeholder="Add details you want to remember."
            multiline
            testID="project-edit-notes"
          />

          <TextField
            label="Target finish date (optional)"
            value={editTargetFinishDate}
            onChangeText={setEditTargetFinishDate}
            placeholder="YYYY-MM-DD"
            autoCapitalize="none"
            keyboardType="numbers-and-punctuation"
            testID="project-edit-target-date"
          />
          <SecondaryButton
            title="Clear target date"
            icon="x"
            onPress={() => setEditTargetFinishDate('')}
            testID="project-edit-clear-target-date"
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
    <KeyboardAwareScrollViewCompat
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={contentContainerStyle}
      bottomOffset={34}
      keyboardShouldPersistTaps="handled"
    >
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
      <Surface style={{ gap: 5 }}>
        <Text style={{ color: colors.mutedForeground, fontSize: 11, fontWeight: '700', letterSpacing: 1 }}>
          TARGET FINISH
        </Text>
        <Text
          style={{
            color: project.targetFinishDate ? colors.primary : colors.mutedForeground,
            fontSize: 15,
            fontWeight: '600',
          }}
        >
          {project.targetFinishDate
            ? formatProjectDate(project.targetFinishDate)
            : 'No target date set'}
        </Text>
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

      <Surface style={{ gap: 9 }}>
        <SectionHeading title="Project notes" />
        <Text style={{ color: project.notes ? colors.foreground : colors.mutedForeground, fontSize: 14, lineHeight: 21 }}>
          {project.notes || 'No notes yet. Add a note when you edit this project.'}
        </Text>
      </Surface>

      <Surface style={{ gap: 14 }}>
        <SectionHeading
          title={`Milestones${milestones.length ? ` · ${milestones.length}` : ''}`}
        />
        {milestones.length === 0 ? (
          <Text style={{ color: colors.mutedForeground, fontSize: 13, lineHeight: 19 }}>
            Record dates as your project takes shape.
          </Text>
        ) : (
          <View style={{ gap: 12 }}>
            {milestones.map((milestone) => (
              <View
                key={milestone.id}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 11 }}
              >
                <View
                  style={{
                    width: 11,
                    height: 11,
                    borderRadius: 6,
                    backgroundColor: colors.clay,
                  }}
                />
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={{ color: colors.foreground, fontSize: 14, fontWeight: '700' }}>
                    {milestone.title}
                  </Text>
                  <Text style={{ color: colors.mutedForeground, fontSize: 12 }}>
                    {milestone.date}
                  </Text>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  <IconButton
                    icon="edit"
                    label={`Edit ${milestone.title}`}
                    onPress={() => beginEditingMilestone(milestone.id)}
                    testID={`project-milestone-edit-${milestone.id}`}
                  />
                  <IconButton
                    icon="trash-2"
                    label={`Remove ${milestone.title}`}
                    destructive
                    onPress={() => confirmDeleteMilestone(milestone.id, milestone.title)}
                    testID={`project-milestone-delete-${milestone.id}`}
                  />
                </View>
              </View>
            ))}
          </View>
        )}
        <View style={{ height: 1, backgroundColor: colors.border }} />
        <TextField
          label="Milestone"
          value={milestoneTitle}
          onChangeText={setMilestoneTitle}
          placeholder="e.g. Cast on"
          testID="project-milestone-title"
        />
        <TextField
          label="Date"
          value={milestoneDate}
          onChangeText={setMilestoneDate}
          placeholder="YYYY-MM-DD"
          autoCapitalize="none"
          keyboardType="numbers-and-punctuation"
          testID="project-milestone-date"
        />
        {milestoneError ? <Notice>{milestoneError}</Notice> : null}
        <PrimaryButton
          title={editingMilestoneId ? 'Save milestone' : 'Add milestone'}
          icon={editingMilestoneId ? 'check' : 'plus'}
          onPress={saveMilestone}
          testID={editingMilestoneId ? 'project-milestone-save' : 'project-milestone-add'}
        />
        {editingMilestoneId ? (
          <SecondaryButton
            title="Cancel editing"
            icon="x"
            onPress={resetMilestoneForm}
            testID="project-milestone-edit-cancel"
          />
        ) : null}
      </Surface>
      <SecondaryButton
        title="Delete project"
        icon="trash-2"
        destructive
        onPress={confirmDelete}
        testID="project-delete"
      />
      <SecondaryButton title="Back to projects" icon="arrow-left" onPress={() => router.back()} />
    </KeyboardAwareScrollViewCompat>
  );
}
