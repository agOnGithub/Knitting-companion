import { useState } from 'react';
import { Alert, Pressable, Text, TextInput, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { router, type Href } from 'expo-router';
import {
  ChoiceChips,
  EmptyState,
  IconButton,
  LoadingPage,
  Page,
  PageTitle,
  PrimaryButton,
  SecondaryButton,
  SectionHeading,
  Surface,
} from '@/components/knit-ui';
import { useAppData } from '@/context/app-data';
import { useColors } from '@/hooks/useColors';
import { filterYarns, YARN_WEIGHT_FILTERS } from '@/utils/yarn-filter';

export default function YarnScreen() {
  const colors = useColors();
  const { yarns, patterns, isReady, storageError, deleteYarn } = useAppData();
  const [search, setSearch] = useState('');
  const [weight, setWeight] = useState('all');
  if (!isReady) return <LoadingPage />;

  const totalSkeins = yarns.reduce((sum, yarn) => sum + yarn.skeins, 0);
  const filteredYarns = filterYarns(yarns, search, weight);
  const hasActiveFilters = search.trim().length > 0 || weight !== 'all';

  const confirmDelete = (id: string, yarnName: string) => {
    Alert.alert(
      'Remove yarn?',
      `${yarnName} will be removed from your stash and unlinked from any projects.`,
      [
        { text: 'Keep yarn', style: 'cancel' },
        { text: 'Remove', style: 'destructive', onPress: () => deleteYarn(id) },
      ],
    );
  };

  const yarnSwatches = [colors.yarnA, colors.yarnB, colors.yarnC, colors.yarnD];

  return (
    <Page>
      <PageTitle
        eyebrow="STASH NOTES"
        title="Yarn"
        subtitle="Know what you have before you cast on."
        action={
          <IconButton
            icon="plus"
            label="Add yarn"
            onPress={() => router.push('/yarn/add' as Href)}
            testID="yarn-add"
          />
        }
      />

      {storageError ? <Text style={{ color: colors.warning, fontSize: 13 }}>{storageError}</Text> : null}
      <Surface style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View>
          <Text style={{ color: colors.mutedForeground, fontSize: 12, fontWeight: '600' }}>
            TOTAL SKEINS IN STASH
          </Text>
          <Text style={{ color: colors.foreground, fontSize: 27, fontWeight: '700', marginTop: 4 }}>
            {totalSkeins}
          </Text>
        </View>
        <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: colors.primary, fontSize: 18, fontWeight: '700' }}>Y</Text>
        </View>
      </Surface>

      {yarns.length > 0 ? (
        <View style={{ gap: 12 }}>
          <View
            style={{
              minHeight: 50,
              borderWidth: 1,
              borderColor: colors.border,
              borderRadius: colors.radius + 8,
              backgroundColor: colors.card,
              paddingHorizontal: 14,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 10,
            }}
          >
            <Feather name="search" size={17} color={colors.mutedForeground} />
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Search name, brand, colourway"
              placeholderTextColor={colors.mutedForeground}
              autoCapitalize="none"
              returnKeyType="search"
              accessibilityLabel="Search yarn by name, brand, or colourway"
              style={{ flex: 1, paddingVertical: 12, color: colors.foreground, fontSize: 14 }}
              testID="yarn-search"
            />
            {search.length > 0 ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Clear yarn search"
                onPress={() => setSearch('')}
                hitSlop={8}
                testID="yarn-search-clear"
              >
                <Feather name="x-circle" size={18} color={colors.mutedForeground} />
              </Pressable>
            ) : null}
          </View>
          <View style={{ gap: 8 }}>
            <Text style={{ color: colors.mutedForeground, fontSize: 12, fontWeight: '600' }}>
              FILTER BY WEIGHT
            </Text>
            <ChoiceChips
              options={YARN_WEIGHT_FILTERS.map((option) => ({ ...option }))}
              value={weight}
              onChange={setWeight}
              testID="yarn-weight-filter"
            />
          </View>
        </View>
      ) : null}

      <SectionHeading
        title={
          hasActiveFilters
            ? `${filteredYarns.length} of ${yarns.length} ${yarns.length === 1 ? 'yarn' : 'yarns'}`
            : `Your yarn${yarns.length ? ` · ${yarns.length}` : ''}`
        }
      />
      {yarns.length === 0 ? (
        <Surface>
          <EmptyState
            icon="circle"
            title="Your stash starts here"
            description="Add yarn with its colourway, weight, skein count, and optional pattern link."
          />
          <PrimaryButton
            title="Add your first yarn"
            icon="plus"
            onPress={() => router.push('/yarn/add' as Href)}
            testID="yarn-empty-add"
          />
        </Surface>
      ) : filteredYarns.length === 0 ? (
        <Surface>
          <EmptyState
            icon="search"
            title="No matching yarn"
            description="Try another name, brand, or colourway, or change the weight filter."
          />
          <SecondaryButton
            title="Clear search and filters"
            onPress={() => {
              setSearch('');
              setWeight('all');
            }}
            testID="yarn-filters-clear"
          />
        </Surface>
      ) : (
        <View style={{ gap: 11 }}>
          {filteredYarns.map((yarn, index) => {
            const linkedPattern = patterns.find((pattern) => pattern.id === yarn.patternId);
            const displayName = [yarn.brand, yarn.name].filter(Boolean).join(' · ');
            return (
              <Surface key={yarn.id} style={{ padding: 14 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 13 }}>
                  <View
                    style={{
                      width: 48,
                      height: 48,
                      borderRadius: 18,
                      backgroundColor: yarnSwatches[index % yarnSwatches.length],
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Text style={{ color: colors.foreground, fontSize: 17, fontWeight: '700' }}>
                      {yarn.name.slice(0, 1).toUpperCase()}
                    </Text>
                  </View>
                  <View style={{ flex: 1, gap: 4 }}>
                    <Text style={{ color: colors.foreground, fontSize: 15, fontWeight: '700' }}>
                      {displayName || yarn.name}
                    </Text>
                    <Text style={{ color: colors.mutedForeground, fontSize: 13 }}>
                      {yarn.colourway || 'Colourway not added'} · {yarn.weight} · {yarn.skeins} {yarn.skeins === 1 ? 'skein' : 'skeins'}
                    </Text>
                    {linkedPattern ? (
                      <Text style={{ color: colors.primary, fontSize: 12, fontWeight: '600' }}>
                        For {linkedPattern.title}
                      </Text>
                    ) : null}
                  </View>
                  <IconButton
                    icon="edit-2"
                    label={`Edit ${displayName || yarn.name}`}
                    onPress={() =>
                      router.push(
                        { pathname: '/yarn/add', params: { editId: yarn.id } } as Href,
                      )
                    }
                    testID={`yarn-edit-${yarn.id}`}
                  />
                  <IconButton
                    icon="minus"
                    label={`Remove ${displayName || yarn.name}`}
                    destructive
                    onPress={() => confirmDelete(yarn.id, displayName || yarn.name)}
                    testID={`yarn-delete-${yarn.id}`}
                  />
                </View>
              </Surface>
            );
          })}
        </View>
      )}
    </Page>
  );
}
