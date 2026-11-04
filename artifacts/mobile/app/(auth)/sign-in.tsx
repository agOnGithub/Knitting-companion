import { useSignIn, useSSO } from '@clerk/expo';
import * as AuthSession from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';
import { Link, router, type Href } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  Platform,
  Pressable,
  Text,
  View,
} from 'react-native';
import { KeyboardAwareScrollViewCompat } from '@/components/KeyboardAwareScrollViewCompat';
import {
  Notice,
  PageTitle,
  PrimaryButton,
  SecondaryButton,
  TextField,
} from '@/components/knit-ui';
import { useColors } from '@/hooks/useColors';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

WebBrowser.maybeCompleteAuthSession();

export default function SignInScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { signIn, fetchStatus } = useSignIn();
  const { startSSOFlow } = useSSO();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (Platform.OS !== 'android') return;
    void WebBrowser.warmUpAsync();
    return () => {
      void WebBrowser.coolDownAsync();
    };
  }, []);

  const submit = async () => {
    setError('');
    setBusy(true);
    try {
      const result = await signIn.password({
        identifier: identifier.trim(),
        password,
      });
      if (result.error) {
        setError(result.error.message);
      } else if (signIn.status === 'complete') {
        await signIn.finalize({
          navigate: ({ decorateUrl }) => {
            router.replace(decorateUrl('/') as Href);
          },
        });
      } else if (signIn.status === 'needs_client_trust') {
        setError('Check your email for a verification code to finish signing in.');
      } else if (signIn.status === 'needs_second_factor') {
        setError('This account needs another verification step. Use Google or Apple sign-in, or contact support.');
      }
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Sign-in could not be completed.');
    } finally {
      setBusy(false);
    }
  };

  const signInWith = async (strategy: 'oauth_google' | 'oauth_apple') => {
    setError('');
    setBusy(true);
    try {
      const { createdSessionId, setActive, signUp } = await startSSOFlow({
        strategy,
        redirectUrl: AuthSession.makeRedirectUri({ scheme: 'knitcompanion' }),
      });
      if (createdSessionId) {
        await setActive!({ session: createdSessionId });
        router.replace('/' as Href);
      } else if (signUp?.status === 'missing_requirements') {
        router.push('/(auth)/complete-profile' as Href);
      } else {
        setError('Sign-in did not finish. Check that this provider is enabled for the app.');
      }
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'Sign-in did not finish. Check that this provider is enabled for the app.',
      );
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
      bottomOffset={30}
    >
      <PageTitle
        eyebrow="KNIT COMPANION"
        title="Welcome back"
        subtitle="Pick up right where your stitches left off."
      />

      <View style={{ gap: 14 }}>
        <TextField
          label="Username or email"
          value={identifier}
          onChangeText={setIdentifier}
          placeholder="Your username or email"
          autoCapitalize="none"
          autoCorrect={false}
          textContentType="username"
          testID="signin-identifier"
        />
        <TextField
          label="Password"
          value={password}
          onChangeText={setPassword}
          placeholder="Your password"
          secureTextEntry
          textContentType="password"
          testID="signin-password"
        />
        <Link href="/(auth)/forgot-password" asChild>
          <Pressable accessibilityRole="link" style={{ alignSelf: 'flex-end', paddingVertical: 4 }}>
            <Text style={{ color: colors.primary, fontWeight: '600', fontSize: 13 }}>
              Forgot password?
            </Text>
          </Pressable>
        </Link>
        {error ? <Notice>{error}</Notice> : null}
        <PrimaryButton
          title="Sign in"
          onPress={submit}
          loading={busy || fetchStatus === 'fetching'}
          disabled={!identifier.trim() || !password}
          testID="signin-submit"
        />
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ flex: 1, height: 1, backgroundColor: colors.border }} />
        <Text style={{ color: colors.mutedForeground, fontSize: 12 }}>OR CONTINUE WITH</Text>
        <View style={{ flex: 1, height: 1, backgroundColor: colors.border }} />
      </View>

      <View style={{ gap: 10 }}>
        <SecondaryButton
          title="Continue with Google"
          icon="globe"
          onPress={() => void signInWith('oauth_google')}
          testID="signin-google"
        />
        <SecondaryButton
          title="Continue with Apple"
          icon="smartphone"
          onPress={() => void signInWith('oauth_apple')}
          testID="signin-apple"
        />
      </View>

      <View style={{ alignItems: 'center', flexDirection: 'row', justifyContent: 'center', gap: 5 }}>
        <Text style={{ color: colors.mutedForeground, fontSize: 14 }}>New to Knit Companion?</Text>
        <Link href="/(auth)/sign-up" asChild>
          <Pressable accessibilityRole="link">
            <Text style={{ color: colors.primary, fontWeight: '700', fontSize: 14 }}>Create an account</Text>
          </Pressable>
        </Link>
      </View>
    </KeyboardAwareScrollViewCompat>
  );
}
