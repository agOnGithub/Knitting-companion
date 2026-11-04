import { useSignUp } from '@clerk/expo';
import { Link, router, type Href } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { KeyboardAwareScrollViewCompat } from '@/components/KeyboardAwareScrollViewCompat';
import {
  Notice,
  PageTitle,
  PrimaryButton,
  TextField,
} from '@/components/knit-ui';
import { useColors } from '@/hooks/useColors';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Platform } from 'react-native';

export default function SignUpScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { signUp, fetchStatus } = useSignUp();
  const [username, setUsername] = useState('');
  const [emailAddress, setEmailAddress] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [stage, setStage] = useState<'details' | 'verify'>('details');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const createAccount = async () => {
    setError('');
    const normalizedUsername = username.trim();
    if (!/^[a-zA-Z0-9_]{3,24}$/.test(normalizedUsername)) {
      setError('Choose a username with 3–24 letters, numbers, or underscores.');
      return;
    }
    setBusy(true);
    try {
      const result = await signUp.password({
        username: normalizedUsername,
        emailAddress: emailAddress.trim(),
        password,
      });
      if (result.error) {
        setError(result.error.message);
        return;
      }
      const verification = await signUp.verifications.sendEmailCode();
      if (verification.error) {
        setError(verification.error.message);
        return;
      }
      setStage('verify');
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Your account could not be created.');
    } finally {
      setBusy(false);
    }
  };

  const verifyEmail = async () => {
    setError('');
    setBusy(true);
    try {
      const result = await signUp.verifications.verifyEmailCode({ code: code.trim() });
      if (result.error) {
        setError(result.error.message);
        return;
      }
      if (signUp.status === 'complete') {
        await signUp.finalize({
          navigate: ({ decorateUrl }) => {
            router.replace(decorateUrl('/') as Href);
          },
        });
      } else {
        setError('Your account needs another step before it can be finished.');
      }
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'That code could not be verified.');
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
      bottomOffset={34}
    >
      <PageTitle
        eyebrow="A PLACE FOR YOUR WIPS"
        title={stage === 'verify' ? 'Check your inbox' : 'Make it yours'}
        subtitle={
          stage === 'verify'
            ? `Enter the verification code sent to ${emailAddress.trim()}.`
            : 'Create your account and keep your knitting life together.'
        }
      />

      <View style={{ gap: 14 }}>
        {stage === 'details' ? (
          <>
            <TextField
              label="Username"
              value={username}
              onChangeText={setUsername}
              placeholder="Choose a unique username"
              autoCapitalize="none"
              autoCorrect={false}
              textContentType="username"
              testID="signup-username"
            />
            <TextField
              label="Email address"
              value={emailAddress}
              onChangeText={setEmailAddress}
              placeholder="you@example.com"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              textContentType="emailAddress"
              testID="signup-email"
            />
            <TextField
              label="Password"
              value={password}
              onChangeText={setPassword}
              placeholder="At least 8 characters"
              secureTextEntry
              textContentType="newPassword"
              testID="signup-password"
            />
          </>
        ) : (
          <TextField
            label="Email verification code"
            value={code}
            onChangeText={setCode}
            placeholder="Enter the code from your email"
            keyboardType="number-pad"
            autoCapitalize="none"
            testID="signup-code"
          />
        )}
        {error ? <Notice>{error}</Notice> : null}
        <PrimaryButton
          title={stage === 'verify' ? 'Verify email' : 'Create account'}
          onPress={stage === 'verify' ? verifyEmail : createAccount}
          loading={busy || fetchStatus === 'fetching'}
          disabled={
            stage === 'verify'
              ? code.trim().length < 4
              : !username.trim() || !emailAddress.trim() || password.length < 8
          }
          testID="signup-submit"
        />
        {stage === 'verify' ? (
          <Pressable
            accessibilityRole="button"
            onPress={async () => {
              const result = await signUp.verifications.sendEmailCode();
              setError(result.error?.message ?? 'A new code has been sent.');
            }}
            style={{ alignSelf: 'center', padding: 8 }}
          >
            <Text style={{ color: colors.primary, fontWeight: '600' }}>Send a new code</Text>
          </Pressable>
        ) : null}
        <View nativeID="clerk-captcha" />
      </View>

      <View style={{ alignItems: 'center', flexDirection: 'row', justifyContent: 'center', gap: 5 }}>
        <Text style={{ color: colors.mutedForeground, fontSize: 14 }}>Already have an account?</Text>
        <Link href="/(auth)/sign-in" asChild>
          <Pressable accessibilityRole="link">
            <Text style={{ color: colors.primary, fontWeight: '700', fontSize: 14 }}>Sign in</Text>
          </Pressable>
        </Link>
      </View>
    </KeyboardAwareScrollViewCompat>
  );
}
