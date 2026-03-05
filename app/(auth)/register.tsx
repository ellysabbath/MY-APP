import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Alert,
  ScrollView,
  Image,
  KeyboardAvoidingView,
  Platform,
  Keyboard,
  TouchableWithoutFeedback,
} from 'react-native';
import { Link, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import 'react-native-get-random-values';
import { v4 as uuidv4 } from 'react-native-uuid/dist/v4';
import { saveUser, savePassword } from '../../utils/storage';
import colors from '../../constants/colors';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function RegisterScreen() {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [address, setAddress] = useState('');
  const [role, setRole] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [profilePicture, setProfilePicture] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Refs for input focus
  const emailRef = useRef<TextInput>(null);
  const mobileRef = useRef<TextInput>(null);
  const addressRef = useRef<TextInput>(null);
  const roleRef = useRef<TextInput>(null);
  const passwordRef = useRef<TextInput>(null);
  const confirmPasswordRef = useRef<TextInput>(null);

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 1,
    });

    if (!result.canceled) {
      setProfilePicture(result.assets[0].uri);
    }
  };

  // Simple hash function (consistent with settings page)
  const simpleHash = (str: string): string => {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    return hash.toString(16);
  };

  const handleRegister = async () => {
    if (!fullName || !email || !mobileNumber || !password || !confirmPassword) {
      Alert.alert('Hitilafu', 'Tafadhali jaza sehemu zote zinazohitajika');
      return;
    }

    if (password !== confirmPassword) {
      Alert.alert('Hitilafu', 'Nenosiri hazilingani');
      return;
    }

    if (password.length < 6) {
      Alert.alert('Hitilafu', 'Nenosiri lazima iwe na angalau herufi 6');
      return;
    }

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      Alert.alert('Hitilafu', 'Tafadhali weka barua pepe sahihi');
      return;
    }

    // Phone validation (basic)
    if (mobileNumber.length < 10) {
      Alert.alert('Hitilafu', 'Namba ya simu lazima iwe na angalau tarakimu 10');
      return;
    }

    setLoading(true);
    try {
      const newUser = {
        id: uuidv4(),
        fullName,
        email,
        mobileNumber,
        address: address || undefined,
        role: role || undefined,
        profilePicture: profilePicture || undefined,
        registeredAt: new Date().toISOString(),
      };

      const saved = await saveUser(newUser);
      
      if (saved) {
        // Save password using the storage function
        const passwordSaved = await savePassword(password);
        
        if (!passwordSaved) {
          console.warn('Password may not have been saved properly');
        }
        
        // Set login status to true
        await AsyncStorage.setItem('@hiyo_logged_in', 'true');
        
        Alert.alert(
          'Naibu', 
          'Usajili wako umefanikiwa',
          [
            { 
              text: 'Sawa', 
              onPress: () => router.replace('/(app)/dashboard') 
            }
          ]
        );
      } else {
        Alert.alert('Hitilafu', 'Imeshindwa kujisajili');
      }
    } catch (error) {
      console.error('Registration error:', error);
      Alert.alert('Hitilafu', 'Imeshindwa kujisajili. Tafadhali jaribu tena.');
    } finally {
      setLoading(false);
    }
  };

  const dismissKeyboard = () => {
    Keyboard.dismiss();
  };

  return (
    <TouchableWithoutFeedback onPress={dismissKeyboard}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.container}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
      >
        <ScrollView 
          contentContainerStyle={styles.scrollContainer}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.header}>
            <TouchableOpacity onPress={() => router.back()}>
              <Ionicons name="arrow-back" size={24} color={colors.text} />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Jisajili</Text>
            <View style={{ width: 24 }} />
          </View>

          <View style={styles.content}>
            <TouchableOpacity style={styles.imagePicker} onPress={pickImage}>
              {profilePicture ? (
                <Image source={{ uri: profilePicture }} style={styles.profileImage} />
              ) : (
                <View style={styles.imagePlaceholder}>
                  <Ionicons name="camera" size={40} color={colors.primary} />
                  <Text style={styles.imagePickerText}>Weka Picha</Text>
                </View>
              )}
            </TouchableOpacity>

            <View style={styles.inputContainer}>
              <Text style={styles.label}>Jina Kamili *</Text>
              <TextInput
                style={styles.input}
                value={fullName}
                onChangeText={setFullName}
                placeholder="Weka jina lako kamili"
                placeholderTextColor={colors.placeholder}
                returnKeyType="next"
                onSubmitEditing={() => emailRef.current?.focus()}
                editable={!loading}
              />
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.label}>Barua Pepe *</Text>
              <TextInput
                ref={emailRef}
                style={styles.input}
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                placeholder="weka barua pepe yako"
                placeholderTextColor={colors.placeholder}
                returnKeyType="next"
                onSubmitEditing={() => mobileRef.current?.focus()}
                editable={!loading}
              />
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.label}>Namba ya Simu *</Text>
              <TextInput
                ref={mobileRef}
                style={styles.input}
                value={mobileNumber}
                onChangeText={setMobileNumber}
                keyboardType="phone-pad"
                placeholder="weka namba ya simu"
                placeholderTextColor={colors.placeholder}
                returnKeyType="next"
                onSubmitEditing={() => addressRef.current?.focus()}
                editable={!loading}
              />
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.label}>Anwani</Text>
              <TextInput
                ref={addressRef}
                style={[styles.input, styles.textArea]}
                value={address}
                onChangeText={setAddress}
                placeholder="weka anwani yako"
                placeholderTextColor={colors.placeholder}
                multiline
                numberOfLines={3}
                textAlignVertical="top"
                returnKeyType="next"
                editable={!loading}
              />
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.label}>Wajibu/Wadhifa</Text>
              <TextInput
                ref={roleRef}
                style={styles.input}
                value={role}
                onChangeText={setRole}
                placeholder="mfano: Mchungaji, Mwinjilisti"
                placeholderTextColor={colors.placeholder}
                returnKeyType="next"
                onSubmitEditing={() => passwordRef.current?.focus()}
                editable={!loading}
              />
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.label}>Nenosiri *</Text>
              <View style={styles.passwordContainer}>
                <TextInput
                  ref={passwordRef}
                  style={styles.passwordInput}
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!showPassword}
                  placeholder="weka nenosiri"
                  placeholderTextColor={colors.placeholder}
                  returnKeyType="next"
                  onSubmitEditing={() => confirmPasswordRef.current?.focus()}
                  editable={!loading}
                />
                <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                  <Ionicons 
                    name={showPassword ? "eye-outline" : "eye-off-outline"} 
                    size={20} 
                    color={colors.textLight} 
                  />
                </TouchableOpacity>
              </View>
              <Text style={styles.hintText}>Lazima iwe na angalau herufi 6</Text>
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.label}>Thibitisha Nenosiri *</Text>
              <View style={styles.passwordContainer}>
                <TextInput
                  ref={confirmPasswordRef}
                  style={styles.passwordInput}
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  secureTextEntry={!showConfirmPassword}
                  placeholder="weka nenosiri tena"
                  placeholderTextColor={colors.placeholder}
                  returnKeyType="done"
                  onSubmitEditing={handleRegister}
                  editable={!loading}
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

            <TouchableOpacity 
              style={[styles.registerButton, loading && styles.disabledButton]}
              onPress={handleRegister}
              disabled={loading}
            >
              <Text style={styles.registerButtonText}>
                {loading ? 'Inasajili...' : 'JISAJILI'}
              </Text>
            </TouchableOpacity>

            <Link href="/(auth)/login" asChild>
              <TouchableOpacity style={styles.loginLink}>
                <Text style={styles.loginText}>
                  Tayari una akaunti? Ingia hapa
                </Text>
              </TouchableOpacity>
            </Link>
            
            <View style={styles.bottomSpace} />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </TouchableWithoutFeedback>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  scrollContainer: {
    flexGrow: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: '#fff',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: colors.primary,
  },
  content: {
    padding: 20,
  },
  imagePicker: {
    alignItems: 'center',
    marginBottom: 30,
  },
  profileImage: {
    width: 120,
    height: 120,
    borderRadius: 60,
  },
  imagePlaceholder: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: colors.background,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: colors.primary,
    borderStyle: 'dashed',
  },
  imagePickerText: {
    color: colors.primary,
    marginTop: 5,
    fontSize: 12,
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
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    backgroundColor: colors.background,
    color: colors.text,
  },
  textArea: {
    minHeight: 80,
    textAlignVertical: 'top',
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
  registerButton: {
    backgroundColor: colors.primary,
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 20,
  },
  registerButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  disabledButton: {
    opacity: 0.7,
  },
  loginLink: {
    marginTop: 20,
    alignItems: 'center',
    paddingVertical: 10,
  },
  loginText: {
    color: colors.primary,
    fontSize: 14,
    textDecorationLine: 'underline',
  },
  bottomSpace: {
    height: 30,
  },
});