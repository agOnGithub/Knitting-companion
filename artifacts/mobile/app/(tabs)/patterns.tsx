import { useState } from 'react';
import { Alert, Linking, Platform, Pressable, Text, TextInput, View } from 'react-native';
import { File } from 'expo-file-system';
import { Paths } from 'expo-file-system';
import { router, type Href } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useRequestPdfDownloadUrl } from '@workspace/api-client-react';
import { EmptyState, IconButton, LoadingPage, Page, PageTitle, PrimaryButton, SectionHeading, Surface } from '@/components/knit-ui';
import { useAppData } from '@/context/app-data';
import { useColors } from '@/hooks/useColors';

export default function PatternsScreen() {
  const colors = useColors();
  const { patterns, isReady, storageError, deletePattern } = useAppData();
  const [search, setSearch] = useState('');
  const requestPdfDownload = useRequestPdfDownloadUrl();
  if (!isReady) return <LoadingPage />;

  const filteredPatterns = patterns.filter((pattern) =>
    `${pattern.title} ${pattern.designer}`.toLowerCase().includes(search.toLowerCase()),
  );

  const openPattern = async (pattern: (typeof patterns)[number]) => {
    try {
      if (pattern.source === 'pdf' && pattern.pdfObjectPath) {
        const { downloadURL } = await requestPdfDownload.mutateAsync({
          data: { objectPath: pattern.pdfObjectPath },
        });
        if (Platform.OS === 'web') {
          await Linking.openURL(downloadURL);
          return;
        }
        const cleanName = (pattern.pdfName ?? `${pattern.title}.pdf`).replace(
          /[^a-zA-Z0-9._-]/g,
          '-',
        );
        const destination = new File(Paths.cache, `${pattern.id}-${cleanName}`);
        const file = await File.downloadFileAsync(downloadURL, destination, {
          idempotent: true,
        });
        if (await File.canPreview(file)) await File.preview(file);
        else Alert.alert('PDF unavailable', 'This file cannot be previewed on this device.');
      } else if (pattern.source === 'pdf' && pattern.pdfUri) {
        if (Platform.OS === 'web') {
          await Linking.openURL(pattern.pdfUri);
          return;
        }
        const file = new File(pattern.pdfUri);
        if (await File.canPreview(file)) await File.preview(file);
        else Alert.alert('PDF unavailable', 'This file cannot be previewed on this device.');
      } else if (pattern.ravelryUrl) {
        await Linking.openURL(pattern.ravelryUrl);
      }
    } catch {
      Alert.alert('Could not open pattern', 'The file or link may no longer be available.');
    }
  };

  const confirmDelete = (id: string, title: string) => {
    Alert.alert(
      'Delete pattern?',
      `“${title}” will be removed. Projects and yarn linked to it will be unlinked.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => deletePattern(id) },
      ],
    );
  };

  return (
    <Page>
      <PageTitle
        eyebrow="YOUR LIBRARY"
        title="Patterns"
        subtitle="Keep your next cast-on close at hand."
        action={
          <IconButton
            icon="plus"
            label="Add a pattern"
            onPress={() => router.push('/patterns/add' as Href)}
            testID="patterns-add"
          />
        }
      />

      {storageError ? <Text style={{ color: colors.warning, fontSize: 13 }}>{storageError}</Text> : null}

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
          placeholder="Search patterns"
          placeholderTextColor={colors.mutedForeground}
          autoCapitalize="none"
          style={{ flex: 1, paddingVertical: 12, color: colors.foreground, fontSize: 14 }}
          testID="patterns-search"
        />
      </View>

      <SectionHeading title={`${filteredPatterns.length} ${filteredPatterns.length === 1 ? 'pattern' : 'patterns'}`} />

      {filteredPatterns.length === 0 ? (
        <Surface>
          <EmptyState
            icon="book-open"
            title={search ? 'No matching patterns' : 'Start your pattern library'}
            description={
              search
                ? 'Try another title or designer name.'
                : 'Save a PDF from your files or keep a Ravelry pattern link here.'
            }
          />
          {!search ? (
            <PrimaryButton
              title="Add your first pattern"
              icon="plus"
              onPress={() => router.push('/patterns/add' as Href)}
              testID="patterns-empty-add"
            />
          ) : null}
        </Surface>
      ) : (
        <View style={{ gap: 11 }}>
          {filteredPatterns.map((pattern) => (
            <Surface key={pattern.id} style={{ padding: 14 }}>
              <View style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => void openPattern(pattern)}
                  style={{ flex: 1, gap: 5, paddingVertical: 2 }}
                  testID={`pattern-open-${pattern.id}`}
                >
                  <Text style={{ color: colors.foreground, fontSize: 16, fontWeight: '700' }}>
                    {pattern.title}
                  </Text>
                  <Text style={{ color: colors.mutedForeground, fontSize: 13 }}>
                    {pattern.designer || 'Designer not added'}
                  </Text>
                  <Text style={{ color: colors.primary, fontSize: 12, fontWeight: '600' }}>
                    {pattern.source === 'pdf' ? `PDF · ${pattern.pdfName ?? 'Pattern file'}` : 'Ravelry link'}
                  </Text>
                </Pressable>
                <IconButton
                  icon="trash-2"
                  label={`Delete ${pattern.title}`}
                  destructive
                  onPress={() => confirmDelete(pattern.id, pattern.title)}
                  testID={`pattern-delete-${pattern.id}`}
                />
              </View>
            </Surface>
          ))}
        </View>
      )}
    </Page>
  );
}
