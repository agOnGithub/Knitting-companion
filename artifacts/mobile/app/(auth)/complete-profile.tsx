import { useSignUp } from '@clerk/expo';
import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { Platform, View } from 'react-native';
import { KeyboardAwareScrollViewCompat } from '@/components/KeyboardAwareScrollViewCompat';
import { Notice, PageTitle, PrimaryButton, TextField } from '@/components/knit-ui';
import { useColors } from '@/hooks/useColors';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function CompleteProfileScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { signUp, fetchStatus } = useSignUp();
  const [username, setUsername] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const complete = async () => {
    setError('');
    if (!/^[a-zA-Z0-9_]{3,24}$/.test(username.trim())) {
      setError('Choose a username with 3–24 letters, numbers, or underscores.');
      return;
    }
    setBusy(true);
    try {
      const result = await signUp.update({ username: username.trim() });
      if (result.error) {
        setError(result.error.message);
        return;
      }
      if (signUp.status === 'complete') {
        await signUp.finalize({
          navigate: ({ decorateUrl }) => router.replace(decorateUrl('/') as Href),
        });
      }
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Your profile could not be completed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAwareScrollViewCompat
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{
        paddingHorizontal: 22,
        paddingTop: Platform.OS === 'web' ? Math.max(insets.top + 18, 84) : insets.top + 22,
        paddingBottom: insets.bottom + 28,
        gap: 20,
      }}
      bottomOffset={32}
    >
      <PageTitle
        eyebrow="ONE LAST THING"
        title="Choose your username"
        subtitle="Your username is unique and lets you sign in without your email."
      />
      <View style={{ gap: 14 }}>
        <TextField
          label="Username"
          value={username}
          onChangeText={setUsername}
          placeholder="3–24 letters, numbers, or underscores"
          autoCapitalize="none"
          autoCorrect={false}
          textContentType="username"
          testID="complete-username"
        />
        {error ? <Notice>{error}</Notice> : null}
        <PrimaryButton
          title="Finish account"
          onPress={complete}
          loading={busy || fetchStatus === 'fetching'}
          disabled={!username.trim()}
          testID="complete-profile-submit"
        />
        <View nativeID="clerk-captcha" />
      </View>
    </KeyboardAwareScrollViewCompat>
  );
}
