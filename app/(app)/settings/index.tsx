import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Keyboard,
  TouchableWithoutFeedback,
  ActivityIndicator,
  Animated,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getUser, updateUser, logout } from '../../../utils/storage';
import colors from '../../../constants/colors';

// Simple hash function (for demo purposes - in production, use proper encryption)
const simpleHash = (str: string): string => {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32-bit integer
  }
  return hash.toString(16);
};

const PASSWORD_KEY = '@user_password';

export default function SettingsScreen() {
  const [loading, setLoading] = useState(false);
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [keyboardOffset] = useState(new Animated.Value(0));
  
  // Form fields
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  
  // User data
  const [user, setUser] = useState<any>(null);

  // Refs for input focus
  const newPasswordRef = useRef<TextInput>(null);
  const confirmPasswordRef = useRef<TextInput>(null);
  const scrollViewRef = useRef<ScrollView>(null);

  useEffect(() => {
    loadUserData();

    // Keyboard event listeners
    const keyboardWillShow = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow',
      (e) => {
        Animated.timing(keyboardOffset, {
          toValue: e.endCoordinates.height,
          duration: 300,
          useNativeDriver: false,
        }).start();
      }
    );

    const keyboardWillHide = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide',
      () => {
        Animated.timing(keyboardOffset, {
          toValue: 0,
          duration: 300,
          useNativeDriver: false,
        }).start();
      }
    );

    return () => {
      keyboardWillShow.remove();
      keyboardWillHide.remove();
    };
  }, []);

  const loadUserData = async () => {
    try {
      const userData = await getUser();
      setUser(userData);
    } catch (error) {
      console.error('Error loading user:', error);
    }
  };

  const handleResetPassword = async () => {
    // Validate inputs
    if (!currentPassword || !newPassword || !confirmPassword) {
      Alert.alert('Hitilafu', 'Tafadhali jaza nenosiri lako la sasa na lipya');
      return;
    }

    if (newPassword.length < 6) {
      Alert.alert('Hitilafu', 'Nenosiri jipya lazima iwe na angalau herufi 6');
      return;
    }

    if (newPassword !== confirmPassword) {
      Alert.alert('Hitilafu', 'Nenosiri jipya na uthibitisho hazilingani');
      return;
    }

    setLoading(true);

    try {
      // Get stored password
      const storedPassword = await AsyncStorage.getItem(PASSWORD_KEY);
      
      // For demo: if no password stored, use a default
      const hashedCurrent = simpleHash(currentPassword);
      const isValid = storedPassword ? storedPassword === hashedCurrent : currentPassword === 'password123';

      if (!isValid) {
        Alert.alert('Hitilafu', 'Nenosiri lako la sasa si sahihi');
        setLoading(false);
        return;
      }

      // Hash and save new password
      const hashedNew = simpleHash(newPassword);
      await AsyncStorage.setItem(PASSWORD_KEY, hashedNew);

      // Clear form
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');

      Alert.alert(
        'Naibu',
        'Nenosiri lako limebadilishwa kwa success',
        [
          {
            text: 'Sawa',
            onPress: () => {
              // Optional: Log out user after password change
              // logout();
              // router.replace('/(auth)/login');
            }
          }
        ]
      );
    } catch (error) {
      console.error('Error resetting password:', error);
      Alert.alert('Hitilafu', 'Imeshindwa kubadilisha nenosiri');
    } finally {
      setLoading(false);
    }
  };

  const handleClearAllData = () => {
    Alert.alert(
      'Ondoa Data Zote',
      'Una uhakika unataka kufuta data zote za app? Kitendo hiki hakiwezi kutenguliwa.',
      [
        { text: 'Ghairi', style: 'cancel' },
        {
          text: 'Futa',
          style: 'destructive',
          onPress: async () => {
            setLoading(true);
            try {
              // Clear all AsyncStorage keys
              const keys = [
                '@hiyo_works',
                '@hiyo_visits',
                '@hiyo_sales',
                '@hiyo_prayers',
                '@hiyo_free_books',
                '@hiyo_follow_ups',
              ];
              await AsyncStorage.multiRemove(keys);
              
              Alert.alert('Naibu', 'Data zote zimefutwa');
            } catch (error) {
              Alert.alert('Hitilafu', 'Imeshindwa kufuta data');
            } finally {
              setLoading(false);
            }
          },
        },
      ]
    );
  };

  const handleLogout = () => {
    Alert.alert(
      'Toka',
      'Una uhakika unataka kutoka?',
      [
        { text: 'Hapana', style: 'cancel' },
        {
          text: 'Ndiyo',
          style: 'destructive',
          onPress: async () => {
            try {
              setLoading(true);
              await logout();
              router.replace('/(auth)/login');
            } catch (error) {
              Alert.alert('Hitilafu', 'Imeshindwa kutoka');
            } finally {
              setLoading(false);
            }
          },
        },
      ]
    );
  };

  const dismissKeyboard = () => {
    Keyboard.dismiss();
  };

  // Scroll to focused input
  const scrollToInput = (ref: React.RefObject<TextInput>) => {
    setTimeout(() => {
      ref.current?.measureLayout(
        scrollViewRef.current as any,
        (x, y) => {
          scrollViewRef.current?.scrollTo({ y: y - 100, animated: true });
        },
        () => {}
      );
    }, 100);
  };

  return (
    <TouchableWithoutFeedback onPress={dismissKeyboard}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.container}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 20}
      >
        <ScrollView
          ref={scrollViewRef}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={true}
          keyboardShouldPersistTaps="handled"
          bounces={false}
        >
          {/* Header with Back Button */}
          <View style={styles.header}>
            <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
              <Ionicons name="arrow-back" size={24} color={colors.text} />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Mipangilio</Text>
            <View style={{ width: 40 }} />
          </View>

          {/* User Info Card */}
          {user && (
            <View style={styles.userCard}>
              <View style={styles.userAvatar}>
                <Text style={styles.userAvatarText}>
                  {user.fullName?.charAt(0).toUpperCase() || 'U'}
                </Text>
              </View>
              <View style={styles.userInfo}>
                <Text style={styles.userName}>{user.fullName || 'Mtumiaji'}</Text>
                <Text style={styles.userEmail}>{user.email || 'Hakuna barua pepe'}</Text>
                <Text style={styles.userPhone}>{user.mobileNumber || 'Hakuna namba'}</Text>
              </View>
            </View>
          )}

          {/* Password Reset Section */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Badilisha Nenosiri</Text>
            <Text style={styles.sectionDescription}>
              Weka nenosiri lako la sasa na lipya ili kubadilisha
            </Text>

            {/* Current Password */}
            <View style={styles.inputContainer}>
              <Text style={styles.label}>Nenosiri la Sasa *</Text>
              <View style={styles.passwordContainer}>
                <TextInput
                  style={styles.passwordInput}
                  value={currentPassword}
                  onChangeText={setCurrentPassword}
                  secureTextEntry={!showCurrentPassword}
                  placeholder="Weka nenosiri lako la sasa"
                  placeholderTextColor={colors.textLight}
                  editable={!loading}
                  returnKeyType="next"
                  onSubmitEditing={() => {
                    newPasswordRef.current?.focus();
                    scrollToInput(newPasswordRef);
                  }}
                  blurOnSubmit={false}
                />
                <TouchableOpacity onPress={() => setShowCurrentPassword(!showCurrentPassword)}>
                  <Ionicons 
                    name={showCurrentPassword ? "eye-outline" : "eye-off-outline"} 
                    size={20} 
                    color={colors.textLight} 
                  />
                </TouchableOpacity>
              </View>
            </View>

            {/* New Password */}
            <View style={styles.inputContainer}>
              <Text style={styles.label}>Nenosiri Jipya *</Text>
              <View style={styles.passwordContainer}>
                <TextInput
                  ref={newPasswordRef}
                  style={styles.passwordInput}
                  value={newPassword}
                  onChangeText={setNewPassword}
                  secureTextEntry={!showNewPassword}
                  placeholder="Weka nenosiri jipya"
                  placeholderTextColor={colors.textLight}
                  editable={!loading}
                  returnKeyType="next"
                  onSubmitEditing={() => {
                    confirmPasswordRef.current?.focus();
                    scrollToInput(confirmPasswordRef);
                  }}
                  onFocus={() => scrollToInput(newPasswordRef)}
                  blurOnSubmit={false}
                />
                <TouchableOpacity onPress={() => setShowNewPassword(!showNewPassword)}>
                  <Ionicons 
                    name={showNewPassword ? "eye-outline" : "eye-off-outline"} 
                    size={20} 
                    color={colors.textLight} 
                  />
                </TouchableOpacity>
              </View>
              <Text style={styles.hintText}>Lazima iwe na angalau herufi 6</Text>
            </View>

            {/* Confirm Password */}
            <View style={styles.inputContainer}>
              <Text style={styles.label}>Thibitisha Nenosiri Jipya *</Text>
              <View style={styles.passwordContainer}>
                <TextInput
                  ref={confirmPasswordRef}
                  style={styles.passwordInput}
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  secureTextEntry={!showConfirmPassword}
                  placeholder="Weka nenosiri jipya tena"
                  placeholderTextColor={colors.textLight}
                  editable={!loading}
                  returnKeyType="done"
                  onFocus={() => scrollToInput(confirmPasswordRef)}
                  onSubmitEditing={handleResetPassword}
                />
                <TouchableOpacity onPress={() => setShowConfirmPassword(!showConfirmPassword)}>
                  <Ionicons 
                    name={showConfirmPassword ? "eye-outline" : "eye-off-outline"} 
                    size={20} 
                    color={colors.textLight} 
                  />
                </TouchableOpacity>
              </View>
            </View>

            {/* Reset Button */}
            <TouchableOpacity
              style={[styles.resetButton, loading && styles.disabledButton]}
              onPress={handleResetPassword}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <>
                  <Ionicons name="lock-closed-outline" size={20} color="#fff" />
                  <Text style={styles.resetButtonText}>Badilisha Nenosiri</Text>
                </>
              )}
            </TouchableOpacity>
          </View>

          {/* Danger Zone */}
          <View style={[styles.section, styles.dangerZone]}>
            <Text style={[styles.sectionTitle, styles.dangerTitle]}>Eneo la Hatari</Text>
            
            {/* Clear All Data */}
            <TouchableOpacity
              style={styles.dangerButton}
              onPress={handleClearAllData}
              disabled={loading}
            >
              <Ionicons name="trash-outline" size={20} color={colors.error} />
              <Text style={styles.dangerButtonText}>Futa Data Zote</Text>
            </TouchableOpacity>

            {/* Logout */}
            <TouchableOpacity
              style={[styles.dangerButton, styles.logoutButton]}
              onPress={handleLogout}
              disabled={loading}
            >
              <Ionicons name="log-out-outline" size={20} color={colors.error} />
              <Text style={styles.dangerButtonText}>Toka kwenye Akaunti</Text>
            </TouchableOpacity>
          </View>

          {/* App Info */}
          <View style={styles.appInfo}>
            <Text style={styles.appName}>HIYO APP</Text>
            <Text style={styles.appVersion}>Toleo 1.0.0</Text>
            <Text style={styles.appCopyright}>© 2024 Hiyo App - Injili Yetu</Text>
          </View>

          {/* Bottom padding for keyboard */}
          <Animated.View style={{ height: keyboardOffset }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </TouchableWithoutFeedback>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 25,
    paddingTop: Platform.OS === 'ios' ? 10 : 0,
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: colors.text,
  },
  userCard: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 15,
    marginBottom: 25,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  userAvatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },
  userAvatarText: {
    color: '#fff',
    fontSize: 24,
    fontWeight: 'bold',
  },
  userInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  userName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.text,
    marginBottom: 4,
  },
  userEmail: {
    fontSize: 14,
    color: colors.textLight,
    marginBottom: 2,
  },
  userPhone: {
    fontSize: 14,
    color: colors.textLight,
  },
  section: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.text,
    marginBottom: 8,
  },
  sectionDescription: {
    fontSize: 14,
    color: colors.textLight,
    marginBottom: 20,
  },
  inputContainer: {
    marginBottom: 15,
  },
  label: {
    fontSize: 14,
    marginBottom: 5,
    color: colors.text,
    fontWeight: '500',
  },
  passwordContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    paddingHorizontal: 12,
    backgroundColor: colors.background,
  },
  passwordInput: {
    flex: 1,
    paddingVertical: 12,
    fontSize: 16,
    color: colors.text,
  },
  hintText: {
    fontSize: 12,
    color: colors.textLight,
    marginTop: 4,
  },
  resetButton: {
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 15,
    borderRadius: 8,
    marginTop: 10,
  },
  resetButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 10,
  },
  disabledButton: {
    opacity: 0.7,
  },
  dangerZone: {
    borderWidth: 1,
    borderColor: colors.error + '40',
    backgroundColor: colors.error + '08',
  },
  dangerTitle: {
    color: colors.error,
  },
  dangerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 15,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  logoutButton: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  dangerButtonText: {
    fontSize: 16,
    color: colors.error,
    marginLeft: 12,
  },
  appInfo: {
    alignItems: 'center',
    marginTop: 20,
  },
  appName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: colors.primary,
    marginBottom: 4,
  },
  appVersion: {
    fontSize: 14,
    color: colors.textLight,
    marginBottom: 2,
  },
  appCopyright: {
    fontSize: 12,
    color: colors.textLight,
  },
});