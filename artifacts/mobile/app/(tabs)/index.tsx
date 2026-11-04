import { useUser } from '@clerk/expo';
import { router, type Href } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import {
  EmptyState,
  LoadingPage,
  Page,
  PageTitle,
  PrimaryButton,
  SecondaryButton,
  SectionHeading,
  StatusBadge,
  Surface,
} from '@/components/knit-ui';
import { useAppData } from '@/context/app-data';
import { useColors } from '@/hooks/useColors';

export default function HomeScreen() {
  const colors = useColors();
  const { user } = useUser();
  const { patterns, yarns, projects, isReady, storageError } = useAppData();
  if (!isReady) return <LoadingPage />;

  const activeProjects = projects
    .filter((project) => project.status !== 'finished')
    .slice(0, 2);
  const firstName = user?.firstName || user?.username || 'maker';

  return (
    <Page>
      <PageTitle
        eyebrow="KNIT COMPANION"
        title={`Hello, ${firstName}`}
        subtitle="A little space for everything on your needles."
      />

      {storageError ? (
        <Text style={{ color: colors.warning, fontSize: 13 }}>{storageError}</Text>
      ) : null}

      <Surface
        style={{
          backgroundColor: colors.primary,
          borderColor: colors.primary,
          padding: 20,
          gap: 14,
        }}
      >
        <Text style={{ color: colors.accent, fontSize: 11, fontWeight: '700', letterSpacing: 1.4 }}>
          YOUR NEXT STITCH
        </Text>
        <Text style={{ color: colors.primaryForeground, fontSize: 23, lineHeight: 29, fontWeight: '700' }}>
          Make room for a little more making.
        </Text>
        <Text style={{ color: colors.heroMuted, fontSize: 14, lineHeight: 20 }}>
          Keep a pattern, your favorite yarn, and the project you are making all in one place.
        </Text>
        <SecondaryButton
          title="Start a project"
          icon="plus"
          onPress={() => router.push('/projects/add' as Href)}
          testID="home-new-project"
        />
      </Surface>

      <View style={{ flexDirection: 'row', gap: 10 }}>
        {[
          { label: 'Patterns', count: patterns.length, icon: 'book-open' as const, path: '/patterns' },
          { label: 'Yarn', count: yarns.reduce((sum, item) => sum + item.skeins, 0), icon: 'circle' as const, path: '/yarn' },
        ].map((item) => (
          <Pressable
            key={item.label}
            accessibilityRole="button"
            onPress={() => router.push(item.path as Href)}
            style={{ flex: 1 }}
          >
            <Surface style={{ minHeight: 100, justifyContent: 'space-between', padding: 15 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text style={{ color: colors.mutedForeground, fontSize: 12, fontWeight: '600' }}>
                  {item.label.toUpperCase()}
                </Text>
                <Text style={{ color: colors.primary, fontSize: 15 }}>↗</Text>
              </View>
              <Text style={{ color: colors.foreground, fontSize: 25, fontWeight: '700' }}>
                {item.count}
              </Text>
            </Surface>
          </Pressable>
        ))}
      </View>

      <View style={{ gap: 12 }}>
        <SectionHeading
          title="On your needles"
          action={
            <Pressable onPress={() => router.push('/projects' as Href)} accessibilityRole="link">
              <Text style={{ color: colors.primary, fontSize: 13, fontWeight: '700' }}>See all</Text>
            </Pressable>
          }
        />
        {activeProjects.length === 0 ? (
          <Surface>
            <EmptyState
              icon="layers"
              title="Your next WIP is waiting"
              description="Pick a pattern and yarn to start tracking your first project."
            />
          </Surface>
        ) : (
          <View style={{ gap: 10 }}>
            {activeProjects.map((project) => {
              const pattern = patterns.find((item) => item.id === project.patternId);
              return (
                <Pressable
                  accessibilityRole="button"
                  key={project.id}
                  onPress={() => router.push(`/projects/${project.id}` as Href)}
                >
                  <Surface style={{ padding: 15 }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 10, alignItems: 'center' }}>
                      <Text style={{ color: colors.foreground, fontWeight: '700', fontSize: 15, flex: 1 }}>
                        {project.title}
                      </Text>
                      <StatusBadge status={project.status} />
                    </View>
                    <Text style={{ color: colors.mutedForeground, fontSize: 13 }}>
                      {pattern?.title ?? 'Pattern not linked'}
                    </Text>
                  </Surface>
                </Pressable>
              );
            })}
          </View>
        )}
      </View>

      <View style={{ gap: 10 }}>
        <SectionHeading title="Keep your library close" />
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}>
            <PrimaryButton
              title="Add pattern"
              icon="book-open"
              onPress={() => router.push('/patterns/add' as Href)}
              testID="home-add-pattern"
            />
          </View>
          <View style={{ flex: 1 }}>
            <SecondaryButton
              title="Add yarn"
              icon="circle"
              onPress={() => router.push('/yarn/add' as Href)}
              testID="home-add-yarn"
            />
          </View>
        </View>
      </View>
    </Page>
  );
}
