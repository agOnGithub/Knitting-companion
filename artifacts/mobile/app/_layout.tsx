import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { AppDataProvider } from '@/context/app-data';
import { LoadingPage } from '@/components/knit-ui';
import { ClerkProvider, useAuth, useUser } from '@clerk/expo';
import { tokenCache } from '@clerk/expo/token-cache';
import { Stack } from 'expo-router';

const queryClient = new QueryClient();
const publishableKey = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY ?? '';
const proxyUrl = process.env.EXPO_PUBLIC_CLERK_PROXY_URL || undefined;

if (!publishableKey) {
  throw new Error('Missing EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY for account sign-in.');
}

function RootLayoutNav() {
  return (
    <Stack screenOptions={{ headerShown: false, headerBackTitle: 'Back' }}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen
        name="(auth)"
        options={{ presentation: 'modal', headerShown: false }}
      />
      <Stack.Screen
        name="patterns/add"
        options={{ presentation: 'modal', headerShown: false }}
      />
      <Stack.Screen
        name="yarn/add"
        options={{ presentation: 'modal', headerShown: false }}
      />
      <Stack.Screen
        name="projects/add"
        options={{ presentation: 'modal', headerShown: false }}
      />
      <Stack.Screen
        name="projects/[id]"
        options={{ presentation: 'modal', headerShown: false }}
      />
    </Stack>
  );
}

function AppRuntime() {
  const { isLoaded } = useAuth();
  const { user } = useUser();
  if (!isLoaded) return <LoadingPage />;
  return (
    <AppDataProvider userId={user?.id ?? null}>
      <RootLayoutNav />
    </AppDataProvider>
  );
}

export default function RootLayout() {
  return (
    <QueryClientProvider client={queryClient}>
      <ClerkProvider
        publishableKey={publishableKey}
        tokenCache={tokenCache}
        proxyUrl={proxyUrl}
      >
        <GestureHandlerRootView style={{ flex: 1 }}>
          <KeyboardProvider>
            <SafeAreaProvider>
              <ErrorBoundary>
                <AppRuntime />
              </ErrorBoundary>
            </SafeAreaProvider>
          </KeyboardProvider>
        </GestureHandlerRootView>
      </ClerkProvider>
    </QueryClientProvider>
  );
}
