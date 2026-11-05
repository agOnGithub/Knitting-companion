import { Pressable, Text, View } from 'react-native';
import { router, type Href } from 'expo-router';
import {
  ChoiceChips,
  EmptyState,
  IconButton,
  LoadingPage,
  Page,
  PageTitle,
  PrimaryButton,
  SectionHeading,
  StatusBadge,
  Surface,
} from '@/components/knit-ui';
import type { ProjectStatus } from '@/context/app-data';
import { useAppData } from '@/context/app-data';
import { useColors } from '@/hooks/useColors';
import { useState } from 'react';
import { formatProjectDate } from '../projects/project-form';

const filters = [
  { label: 'All', value: 'all' },
  { label: 'New', value: 'new' },
  { label: 'In progress', value: 'in_progress' },
  { label: 'On hold', value: 'on_hold' },
  { label: 'Finished', value: 'finished' },
];

export default function ProjectsScreen() {
  const colors = useColors();
  const { projects, patterns, yarns, isReady, storageError } = useAppData();
  const [filter, setFilter] = useState('all');
  if (!isReady) return <LoadingPage />;

  const visibleProjects = projects.filter(
    (project) => filter === 'all' || project.status === filter,
  );

  return (
    <Page>
      <PageTitle
        eyebrow="ON YOUR NEEDLES"
        title="Projects"
        subtitle="From the first stitch to the final block."
        action={
          <IconButton
            icon="plus"
            label="Start a project"
            onPress={() => router.push('/projects/add' as Href)}
            testID="projects-add"
          />
        }
      />

      {storageError ? <Text style={{ color: colors.warning, fontSize: 13 }}>{storageError}</Text> : null}
      <ChoiceChips
        options={filters}
        value={filter}
        onChange={setFilter}
        testID="project-filter"
      />

      <SectionHeading title={`${visibleProjects.length} ${visibleProjects.length === 1 ? 'project' : 'projects'}`} />
      {visibleProjects.length === 0 ? (
        <Surface>
          <EmptyState
            icon="layers"
            title={filter === 'all' ? 'A blank page, in the best way' : 'Nothing in this stage'}
            description={
              filter === 'all'
                ? 'Choose a pattern and yarn from your library to start a project.'
                : 'Move a project into this stage when you are ready.'
            }
          />
          {filter === 'all' ? (
            <PrimaryButton
              title="Start your first project"
              icon="plus"
              onPress={() => router.push('/projects/add' as Href)}
              testID="projects-empty-add"
            />
          ) : null}
        </Surface>
      ) : (
        <View style={{ gap: 11 }}>
          {visibleProjects.map((project) => {
            const pattern = patterns.find((item) => item.id === project.patternId);
            const yarn = yarns.find((item) => item.id === project.yarnId);
            return (
              <Pressable
                accessibilityRole="button"
                key={project.id}
                onPress={() => router.push(`/projects/${project.id}` as Href)}
                testID={`project-open-${project.id}`}
              >
                <Surface style={{ padding: 15 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
                    <Text style={{ flex: 1, color: colors.foreground, fontSize: 16, fontWeight: '700' }}>
                      {project.title}
                    </Text>
                    <StatusBadge status={project.status as ProjectStatus} />
                  </View>
                  <View style={{ gap: 4 }}>
                    <Text style={{ color: colors.mutedForeground, fontSize: 13 }}>
                      Pattern · {pattern?.title ?? 'No pattern linked'}
                    </Text>
                    <Text style={{ color: colors.mutedForeground, fontSize: 13 }}>
                      Yarn · {yarn ? `${yarn.brand ? `${yarn.brand} · ` : ''}${yarn.name}` : 'No yarn linked'}
                    </Text>
                    {project.targetFinishDate ? (
                      <Text style={{ color: colors.primary, fontSize: 12, fontWeight: '600' }}>
                        Target finish · {formatProjectDate(project.targetFinishDate)}
                      </Text>
                    ) : null}
                  </View>
                </Surface>
              </Pressable>
            );
          })}
        </View>
      )}
    </Page>
  );
}
