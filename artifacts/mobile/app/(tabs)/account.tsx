import { useClerk, useUser } from '@clerk/expo';
import { Text, View } from 'react-native';
import {
  LoadingPage,
  Page,
  PageTitle,
  PrimaryButton,
  SectionHeading,
  Surface,
} from '@/components/knit-ui';
import { useAppData } from '@/context/app-data';
import { useColors } from '@/hooks/useColors';

export default function AccountScreen() {
  const colors = useColors();
  const { user } = useUser();
  const { signOut } = useClerk();
  const {
    patterns,
    yarns,
    projects,
    storageError,
    syncError,
    syncStatus,
    isReady,
  } = useAppData();
  const email = user?.primaryEmailAddress?.emailAddress ?? 'No email address';
  const username = user?.username ?? 'Add a username in your account settings';
  if (!isReady) return <LoadingPage />;

  return (
    <Page>
      <PageTitle
        eyebrow="YOUR ACCOUNT"
        title="Maker profile"
        subtitle="Your own corner of the knitting basket."
      />

      {storageError ? <Text style={{ color: colors.warning, fontSize: 13 }}>{storageError}</Text> : null}
      {syncError ? <Text style={{ color: colors.warning, fontSize: 13 }}>{syncError}</Text> : null}

      <Surface style={{ padding: 18 }}>
        <View
          style={{
            width: 62,
            height: 62,
            borderRadius: 24,
            backgroundColor: colors.accent,
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 4,
          }}
        >
          <Text style={{ color: colors.primary, fontSize: 25, fontWeight: '700' }}>
            {(user?.username ?? user?.firstName ?? 'K').slice(0, 1).toUpperCase()}
          </Text>
        </View>
        <Text style={{ color: colors.foreground, fontSize: 20, fontWeight: '700' }}>
          {user?.firstName || user?.username || 'Knitting maker'}
        </Text>
        <Text style={{ color: colors.mutedForeground, fontSize: 14 }}>{email}</Text>
        <View style={{ height: 1, backgroundColor: colors.border, marginVertical: 6 }} />
        <View style={{ gap: 4 }}>
          <Text style={{ color: colors.mutedForeground, fontSize: 11, fontWeight: '700', letterSpacing: 1 }}>
            USERNAME
          </Text>
          <Text style={{ color: colors.foreground, fontSize: 15, fontWeight: '600' }}>{username}</Text>
        </View>
      </Surface>

      <View style={{ gap: 12 }}>
        <SectionHeading title="Your library at a glance" />
        <Surface style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 10 }}>
          {[
            { label: 'Patterns', count: patterns.length },
            { label: 'Yarns', count: yarns.length },
            { label: 'Projects', count: projects.length },
          ].map((item) => (
            <View key={item.label} style={{ alignItems: 'center', flex: 1, gap: 4 }}>
              <Text style={{ color: colors.primary, fontSize: 22, fontWeight: '700' }}>{item.count}</Text>
              <Text style={{ color: colors.mutedForeground, fontSize: 12 }}>{item.label}</Text>
            </View>
          ))}
        </Surface>
      </View>

      <Surface style={{ gap: 8 }}>
        <Text style={{ color: colors.foreground, fontSize: 15, fontWeight: '700' }}>
          Library backup
        </Text>
        <Text style={{ color: colors.mutedForeground, fontSize: 13, lineHeight: 19 }}>
          {syncStatus}
        </Text>
        <Text style={{ color: colors.mutedForeground, fontSize: 12, lineHeight: 18 }}>
          Patterns, PDFs, yarn, and project progress are linked to this account and available on your other signed-in devices.
        </Text>
      </Surface>

      <PrimaryButton
        title="Sign out"
        icon="log-out"
        onPress={() => void signOut()}
        testID="account-signout"
      />
    </Page>
  );
}
