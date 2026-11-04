import { useSignIn } from '@clerk/expo';
import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { Platform, View } from 'react-native';
import { KeyboardAwareScrollViewCompat } from '@/components/KeyboardAwareScrollViewCompat';
import {
  Notice,
  PageTitle,
  PrimaryButton,
  TextField,
} from '@/components/knit-ui';
import { useColors } from '@/hooks/useColors';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  canSubmitPasswordReset,
  requestPasswordReset,
  submitPasswordReset,
  verifyPasswordResetCode,
} from '@/auth/auth-flows';

export default function ForgotPasswordScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { signIn, fetchStatus } = useSignIn();
  const [emailAddress, setEmailAddress] = useState('');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [stage, setStage] = useState<'email' | 'code' | 'password'>('email');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const sendCode = async () => {
    setError('');
    setBusy(true);
    try {
      const result = await requestPasswordReset(emailAddress, {
        create: (input) => signIn.create(input),
        sendCode: () => signIn.resetPasswordEmailCode.sendCode(),
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setStage('code');
    } finally {
      setBusy(false);
    }
  };

  const verifyCode = async () => {
    setError('');
    setBusy(true);
    try {
      const result = await verifyPasswordResetCode(
        code,
        (input) => signIn.resetPasswordEmailCode.verifyCode(input),
      );
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setStage('password');
    } finally {
      setBusy(false);
    }
  };

  const savePassword = async () => {
    setError('');
    setBusy(true);
    try {
      const result = await submitPasswordReset(newPassword, {
        submit: (input) => signIn.resetPasswordEmailCode.submitPassword(input),
        isComplete: () => signIn.status === 'complete',
        finalize: () =>
          signIn.finalize({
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
      bottomOffset={32}
    >
      <PageTitle
        eyebrow="ACCOUNT RECOVERY"
        title={
          stage === 'email'
            ? 'Reset password'
            : stage === 'code'
              ? 'Check your email'
              : 'Choose a new password'
        }
        subtitle={
          stage === 'email'
            ? 'We will send a one-time code to the email on your account.'
            : stage === 'code'
              ? `Enter the code sent to ${emailAddress.trim()}.`
              : 'Use your new password the next time you sign in.'
        }
      />
      <View style={{ gap: 14 }}>
        {stage === 'email' ? (
          <TextField
            label="Account email"
            value={emailAddress}
            onChangeText={setEmailAddress}
            placeholder="you@example.com"
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            testID="reset-email"
          />
        ) : stage === 'code' ? (
          <TextField
            label="Reset code"
            value={code}
            onChangeText={setCode}
            placeholder="Enter the code from your email"
            keyboardType="number-pad"
            testID="reset-code"
          />
        ) : (
          <TextField
            label="New password"
            value={newPassword}
            onChangeText={setNewPassword}
            placeholder="At least 8 characters"
            secureTextEntry
            textContentType="newPassword"
            testID="reset-new-password"
          />
        )}
        {error ? <Notice>{error}</Notice> : null}
        <PrimaryButton
          title={
            stage === 'email'
              ? 'Send reset code'
              : stage === 'code'
                ? 'Verify code'
                : 'Save new password'
          }
          onPress={stage === 'email' ? sendCode : stage === 'code' ? verifyCode : savePassword}
          loading={busy || fetchStatus === 'fetching'}
          disabled={
            !canSubmitPasswordReset(stage, emailAddress, code, newPassword)
          }
          testID="reset-submit"
        />
      </View>
    </KeyboardAwareScrollViewCompat>
  );
}
