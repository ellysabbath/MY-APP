import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import colors from '../../constants/colors';
import { Platform } from 'react-native';

export default function AppLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.primary + '80',
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopWidth: 1,
          borderTopColor: colors.border,
          height: Platform.OS === 'ios' ? 85 : 135,
          paddingBottom: Platform.OS === 'ios' ? 25 : 10,
          paddingTop: 5,
        },
        tabBarItemStyle: {
          paddingVertical: 5,
        },
        tabBarIconStyle: {
          marginTop: 0,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '500',
          marginBottom: Platform.OS === 'ios' ? 0 : 2,
        },
        headerStyle: {
          backgroundColor: colors.primary,
        },
        headerTintColor: '#fff',
        headerTitleStyle: {
          fontWeight: 'bold',
          fontSize: 18,
        },
      }}
    >
      {/* ONLY THESE THREE TABS WILL BE VISIBLE */}
      <Tabs.Screen
        name="dashboard/index"
        options={{
          title: 'Dashibodi',
          tabBarIcon: ({ color, size, focused }) => (
            <Ionicons 
              name={focused ? "home" : "home-outline"} 
              size={size} 
              color={focused ? colors.primary : colors.primary + '80'}
            />
          ),
        }}
      />
      
      <Tabs.Screen
        name="profile/index"
        options={{
          title: 'Wasifu',
          tabBarIcon: ({ color, size, focused }) => (
            <Ionicons 
              name={focused ? "person" : "person-outline"} 
              size={size} 
              color={focused ? colors.primary : colors.primary + '80'}
            />
          ),
        }}
      />
      
      <Tabs.Screen
        name="settings/index"
        options={{
          title: 'Mipangilio',
          tabBarIcon: ({ color, size, focused }) => (
            <Ionicons 
              name={focused ? "settings" : "settings-outline"} 
              size={size} 
              color={focused ? colors.primary : colors.primary + '80'}
            />
          ),
        }}
      />

      {/* ALL THESE ARE HIDDEN - ONLY ACCESSIBLE VIA NAVIGATION */}
      <Tabs.Screen
        name="sales/index"
        options={{
          href: null,
        }}
      />
      
      <Tabs.Screen
        name="visits/index"
        options={{
          href: null,
        }}
      />
      
      <Tabs.Screen
        name="prayers/index"
        options={{
          href: null,
        }}
      />
      
      <Tabs.Screen
        name="freebooks/index"
        options={{
          href: null,
        }}
      />
      
      <Tabs.Screen
        name="followups/index"
        options={{
          href: null, // THIS IS CORRECT - SHOULD BE HIDDEN
        }}
      />
      
      <Tabs.Screen
        name="analytics/index"
        options={{
          href: null,
        }}
      />
    </Tabs>
  );
}