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
import {
  beginUsernameSignUp,
  canSubmitSignUpCode,
  canSubmitSignUpDetails,
  verifySignUpEmail,
} from '@/auth/auth-flows';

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
    setBusy(true);
    try {
      const result = await beginUsernameSignUp(
        { username, emailAddress, password },
        {
          create: (input) => signUp.password(input),
          sendVerification: () => signUp.verifications.sendEmailCode(),
        },
      );
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setStage('verify');
    } finally {
      setBusy(false);
    }
  };

  const verifyEmail = async () => {
    setError('');
    setBusy(true);
    try {
      const result = await verifySignUpEmail({
        code,
        verify: (input) => signUp.verifications.verifyEmailCode(input),
        isComplete: () => signUp.status === 'complete',
        finalize: () =>
          signUp.finalize({
            navigate: ({ decorateUrl }) => {
              router.replace(decorateUrl('/') as Href);
            },
          }),
      });
      if (!result.ok) {
        setError(result.error);
      }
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
              ? !canSubmitSignUpCode(code)
              : !canSubmitSignUpDetails(username, emailAddress, password)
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
