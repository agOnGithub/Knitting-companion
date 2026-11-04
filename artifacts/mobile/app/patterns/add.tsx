import * as DocumentPicker from 'expo-document-picker';
import * as Haptics from 'expo-haptics';
import { File, Paths } from 'expo-file-system';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Platform, Text, View } from 'react-native';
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

export default function AddPatternScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { addPattern, isReady } = useAppData();
  const [source, setSource] = useState<'pdf' | 'ravelry'>('pdf');
  const [title, setTitle] = useState('');
  const [designer, setDesigner] = useState('');
  const [ravelryUrl, setRavelryUrl] = useState('');
  const [pdfUri, setPdfUri] = useState('');
  const [pdfName, setPdfName] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const choosePdf = async () => {
    setError('');
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'application/pdf',
        copyToCacheDirectory: true,
        multiple: false,
      });
      if (result.canceled) return;
      const asset = result.assets[0];
      if (!asset || !asset.name.toLowerCase().endsWith('.pdf')) {
        setError('Choose a PDF file to add this pattern.');
        return;
      }
      const cleanName = asset.name.replace(/[^a-zA-Z0-9._-]/g, '-');
      const destination = new File(Paths.document, `${Date.now()}-${cleanName}`);
      await new File(asset.uri).copy(destination);
      setPdfUri(destination.uri);
      setPdfName(asset.name);
    } catch {
      setError('The PDF could not be copied into your library. Please try another file.');
    }
  };

  const save = async () => {
    setError('');
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError('Add a title for this pattern.');
      return;
    }
    if (source === 'pdf' && !pdfUri) {
      setError('Choose a PDF file before saving.');
      return;
    }
    if (source === 'ravelry') {
      try {
        const parsed = new URL(ravelryUrl.trim());
        if (
          parsed.protocol !== 'https:' ||
          !(parsed.hostname === 'ravelry.com' || parsed.hostname.endsWith('.ravelry.com'))
        ) {
          setError('Enter a secure link from ravelry.com.');
          return;
        }
      } catch {
        setError('Enter a valid Ravelry pattern URL.');
        return;
      }
    }

    setBusy(true);
    try {
      addPattern({
        title: trimmedTitle,
        designer: designer.trim(),
        source,
        ...(source === 'pdf' ? { pdfUri, pdfName } : { ravelryUrl: ravelryUrl.trim() }),
      });
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.back();
    } catch {
      setError('The pattern could not be saved. Please try again.');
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
        eyebrow="PATTERN LIBRARY"
        title="Add a pattern"
        subtitle="Save a PDF or keep a Ravelry pattern link."
      />
      <View style={{ gap: 15 }}>
        <TextField
          label="Pattern title"
          value={title}
          onChangeText={setTitle}
          placeholder="e.g. Sunday Cardigan"
          autoCapitalize="words"
          testID="pattern-title"
        />
        <TextField
          label="Designer (optional)"
          value={designer}
          onChangeText={setDesigner}
          placeholder="Who designed it?"
          autoCapitalize="words"
          testID="pattern-designer"
        />
        <View style={{ gap: 9 }}>
          <Text style={{ color: colors.foreground, fontSize: 13, fontWeight: '600' }}>
            Pattern source
          </Text>
          <ChoiceChips
            options={[
              { label: 'PDF file', value: 'pdf' },
              { label: 'Ravelry link', value: 'ravelry' },
            ]}
            value={source}
            onChange={(value) => setSource(value as 'pdf' | 'ravelry')}
            testID="pattern-source"
          />
        </View>
        {source === 'pdf' ? (
          <View style={{ gap: 10 }}>
            <SecondaryButton
              title={pdfName ? 'Choose a different PDF' : 'Choose PDF from device'}
              icon="file-text"
              onPress={() => void choosePdf()}
              testID="pattern-pdf-picker"
            />
            {pdfName ? (
              <Text style={{ color: colors.primary, fontSize: 13, fontWeight: '600' }}>
                Saved on this device · {pdfName}
              </Text>
            ) : (
              <Text style={{ color: colors.mutedForeground, fontSize: 12, lineHeight: 18 }}>
                The file is copied into the app so it stays available in your library.
              </Text>
            )}
          </View>
        ) : (
          <TextField
            label="Ravelry pattern URL"
            value={ravelryUrl}
            onChangeText={setRavelryUrl}
            placeholder="https://www.ravelry.com/patterns/..."
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            testID="pattern-ravelry-url"
          />
        )}
        {error ? <Notice>{error}</Notice> : null}
        <PrimaryButton
          title="Save pattern"
          icon="check"
          onPress={() => void save()}
          loading={busy}
          disabled={!title.trim() || (source === 'pdf' ? !pdfUri : !ravelryUrl.trim())}
          testID="pattern-save"
        />
        <SecondaryButton title="Cancel" onPress={() => router.back()} testID="pattern-cancel" />
      </View>
    </KeyboardAwareScrollViewCompat>
  );
}
