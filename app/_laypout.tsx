import { Stack } from 'expo-router';
import { useEffect, useState } from 'react';
import { isLoggedIn } from '../utils/storage';
import { router, useSegments } from 'expo-router';
import { View, ActivityIndicator } from 'react-native';
import colors from '../constants/colors';

export default function RootLayout() {
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const segments = useSegments();

  useEffect(() => {
    checkAuth();
  }, []);

  useEffect(() => {
    if (!isLoading) {
      const inAuthGroup = segments[0] === '(auth)';
      
      if (isAuthenticated && inAuthGroup) {
        // If user is authenticated and trying to access auth screens, redirect to app
        router.replace('/(app)/dashboard');
      } else if (!isAuthenticated && !inAuthGroup && segments[0] !== 'index') {
        // If user is not authenticated and trying to access protected screens, redirect to login
        router.replace('/(auth)/login');
      }
    }
  }, [isAuthenticated, isLoading, segments]);

  const checkAuth = async () => {
    try {
      const loggedIn = await isLoggedIn();
      setIsAuthenticated(loggedIn);
      
      // Small delay to ensure navigation is ready
      setTimeout(() => {
        if (loggedIn) {
          router.replace('/(app)/dashboard');
        }
      }, 100);
    } catch (error) {
      console.log('Auth check error:', error);
      setIsAuthenticated(false);
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.primary }}>
        <ActivityIndicator size="large" color="#fff" />
      </View>
    );
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="(auth)" />
      <Stack.Screen name="(app)" />
    </Stack>
  );
}