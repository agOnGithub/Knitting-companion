import { router, useLocalSearchParams, type Href } from 'expo-router';
import { Text, View } from 'react-native';
import {
  ChoiceChips,
  LoadingPage,
  Page,
  PageTitle,
  SecondaryButton,
  StatusBadge,
  Surface,
} from '@/components/knit-ui';
import type { ProjectStatus } from '@/context/app-data';
import { useAppData } from '@/context/app-data';
import { useColors } from '@/hooks/useColors';

const statusOptions = [
  { label: 'New', value: 'new' },
  { label: 'In progress', value: 'in_progress' },
  { label: 'On hold', value: 'on_hold' },
  { label: 'Finished', value: 'finished' },
];

export default function ProjectDetailScreen() {
  const colors = useColors();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { projects, patterns, yarns, updateProject, isReady } = useAppData();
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

  return (
    <Page>
      <PageTitle
        eyebrow="PROJECT DETAILS"
        title={project.title}
        subtitle="Update its status as the work takes shape."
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
