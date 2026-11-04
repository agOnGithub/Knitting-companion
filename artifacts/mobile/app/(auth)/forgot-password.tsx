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
      const created = await signIn.create({ identifier: emailAddress.trim() });
      if (created.error) {
        setError(created.error.message);
        return;
      }
      const sent = await signIn.resetPasswordEmailCode.sendCode();
      if (sent.error) {
        setError(sent.error.message);
        return;
      }
      setStage('code');
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'A reset code could not be sent.');
    } finally {
      setBusy(false);
    }
  };

  const verifyCode = async () => {
    setError('');
    setBusy(true);
    try {
      const result = await signIn.resetPasswordEmailCode.verifyCode({ code: code.trim() });
      if (result.error) {
        setError(result.error.message);
        return;
      }
      setStage('password');
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'That code could not be verified.');
    } finally {
      setBusy(false);
    }
  };

  const savePassword = async () => {
    setError('');
    setBusy(true);
    try {
      const result = await signIn.resetPasswordEmailCode.submitPassword({
        password: newPassword,
      });
      if (result.error) {
        setError(result.error.message);
        return;
      }
      if (signIn.status === 'complete') {
        await signIn.finalize({
          navigate: ({ decorateUrl }) => {
            router.replace(decorateUrl('/') as Href);
          },
        });
      }
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Your password could not be changed.');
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
            stage === 'email'
              ? !emailAddress.trim()
              : stage === 'code'
                ? !code.trim()
                : newPassword.length < 8
          }
          testID="reset-submit"
        />
      </View>
    </KeyboardAwareScrollViewCompat>
  );
}
