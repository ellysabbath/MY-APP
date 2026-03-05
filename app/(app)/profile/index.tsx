import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Alert,
  TextInput,
  ActivityIndicator,
  SafeAreaView,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { getUser, updateUser, logout, getWorks, getVisits, getSales, getPrayers } from '../../../utils/storage';
import colors from '../../../constants/colors';

// Types
interface User {
  id?: string;
  fullName: string;
  email: string;
  mobileNumber: string;
  address?: string;
  role?: string;
  profilePicture?: string;
  registeredAt: string;
}

interface Stats {
  works: number;
  visits: number;
  sales: number;
  prayers: number;
  totalSales: number;
}

interface Sale {
  total: number;
}

export default function ProfileScreen(): JSX.Element {
  const [user, setUser] = useState<User | null>(null);
  const [stats, setStats] = useState<Stats>({
    works: 0,
    visits: 0,
    sales: 0,
    prayers: 0,
    totalSales: 0,
  });
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [editForm, setEditForm] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  // Load initial data
  useEffect(() => {
    loadUserData();
    loadStats();
  }, []);

  const loadUserData = async (): Promise<void> => {
    try {
      const userData = await getUser();
      setUser(userData);
      setEditForm(userData);
    } catch (error) {
      Alert.alert('Error', 'Failed to load user data');
    } finally {
      setLoading(false);
    }
  };

  const loadStats = async (): Promise<void> => {
    try {
      const [works, visits, sales, prayers] = await Promise.all([
        getWorks(),
        getVisits(),
        getSales(),
        getPrayers(),
      ]);

      const totalSalesAmount = (sales as Sale[]).reduce(
        (sum: number, sale: Sale) => sum + (sale.total || 0), 
        0
      );

      setStats({
        works: works.length,
        visits: visits.length,
        sales: sales.length,
        prayers: prayers.length,
        totalSales: totalSalesAmount,
      });
    } catch (error) {
      console.error('Error loading stats:', error);
    }
  };

  const pickImage = async (): Promise<void> => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      
      if (status !== 'granted') {
        Alert.alert('Ruhusa inahitajika', 'Tafadhali ruhusu upatikanaji wa picha');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]?.uri && editForm) {
        setEditForm({ ...editForm, profilePicture: result.assets[0].uri });
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to pick image');
    }
  };

  const handleUpdateProfile = async (): Promise<void> => {
    if (!editForm) return;

    try {
      const updated = await updateUser(editForm);
      if (updated) {
        setUser(editForm);
        setIsEditing(false);
        Alert.alert('Naibu', 'Wasifu umebadilishwa kwa mafanikio');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to update profile');
    }
  };

  const handleLogout = useCallback((): void => {
    Alert.alert(
      'Ondoka',
      'Una uhakika unataka kuondoka?',
      [
        { 
          text: 'Ghairi', 
          style: 'cancel' 
        },
        {
          text: 'Ondoka',
          style: 'destructive',
          onPress: async () => {
            try {
              await logout();
              router.replace('/(auth)/login');
            } catch (error) {
              Alert.alert('Error', 'Failed to logout');
            }
          },
        },
      ]
    );
  }, []);

  const handleCancelEdit = useCallback((): void => {
    setIsEditing(false);
    setEditForm(user);
  }, [user]);

  const handleInputChange = useCallback((field: keyof User, value: string): void => {
    if (editForm) {
      setEditForm({ ...editForm, [field]: value });
    }
  }, [editForm]);

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>Inapakia...</Text>
      </View>
    );
  }

  if (!user || !editForm) {
    return (
      <View style={styles.errorContainer}>
        <Ionicons name="alert-circle" size={48} color={colors.error} />
        <Text style={styles.errorText}>Hakuna data ya mtumiaji</Text>
        <TouchableOpacity 
          style={styles.retryButton} 
          onPress={loadUserData}
        >
          <Text style={styles.retryButtonText}>Jaribu tena</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const formatDate = (dateString: string): string => {
    try {
      return new Date(dateString).toLocaleDateString('sw-TZ', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
    } catch {
      return 'Tarehe haijulikani';
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView 
        style={styles.container}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity 
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <Ionicons name="arrow-back" size={24} color={colors.primary} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>WASIFU WANGU</Text>
        </View>

        {/* Profile Card */}
        <View style={styles.profileCard}>
          <View style={styles.profileImageContainer}>
            {user.profilePicture ? (
              <Image 
                source={{ uri: user.profilePicture }} 
                style={styles.profileImage} 
              />
            ) : (
              <View style={styles.profileImagePlaceholder}>
                <Text style={styles.profileImagePlaceholderText}>
                  {user.fullName?.charAt(0).toUpperCase() || 'U'}
                </Text>
              </View>
            )}
            
            {isEditing && (
              <TouchableOpacity 
                style={styles.changePhotoButton} 
                onPress={pickImage}
                activeOpacity={0.7}
              >
                <Ionicons name="camera" size={20} color="#fff" />
              </TouchableOpacity>
            )}
          </View>

          {!isEditing ? (
            // View Mode
            <>
              <Text style={styles.profileName}>{user.fullName}</Text>
              <Text style={styles.profileRole}>
                {user.role || 'Mwinjilisti'}
              </Text>
              
              <View style={styles.profileInfo}>
                <View style={styles.infoRow}>
                  <Ionicons name="mail-outline" size={18} color={colors.textLight} />
                  <Text style={styles.infoText}>{user.email}</Text>
                </View>
                
                <View style={styles.infoRow}>
                  <Ionicons name="call-outline" size={18} color={colors.textLight} />
                  <Text style={styles.infoText}>{user.mobileNumber}</Text>
                </View>
                
                {user.address && (
                  <View style={styles.infoRow}>
                    <Ionicons name="location-outline" size={18} color={colors.textLight} />
                    <Text style={styles.infoText}>{user.address}</Text>
                  </View>
                )}
                
                <View style={styles.infoRow}>
                  <Ionicons name="calendar-outline" size={18} color={colors.textLight} />
                  <Text style={styles.infoText}>
                    Alijiunga: {formatDate(user.registeredAt)}
                  </Text>
                </View>
              </View>

              <TouchableOpacity 
                style={styles.editButton}
                onPress={() => setIsEditing(true)}
                activeOpacity={0.8}
              >
                <Ionicons name="create-outline" size={20} color="#fff" />
                <Text style={styles.editButtonText}>Hariri Wasifu</Text>
              </TouchableOpacity>
            </>
          ) : (
            // Edit Mode
            <View style={styles.editForm}>
              <TouchableOpacity 
                style={styles.cancelEdit} 
                onPress={handleCancelEdit}
                activeOpacity={0.7}
              >
                <Ionicons name="close" size={24} color={colors.error} />
              </TouchableOpacity>

              <View style={styles.inputContainer}>
                <Text style={styles.label}>Jina Kamili</Text>
                <TextInput
                  style={styles.input}
                  value={editForm.fullName}
                  onChangeText={(text) => handleInputChange('fullName', text)}
                  placeholder="Ingiza jina kamili"
                />
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.label}>Barua Pepe</Text>
                <TextInput
                  style={styles.input}
                  value={editForm.email}
                  onChangeText={(text) => handleInputChange('email', text)}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  placeholder="example@email.com"
                />
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.label}>Namba ya Simu</Text>
                <TextInput
                  style={styles.input}
                  value={editForm.mobileNumber}
                  onChangeText={(text) => handleInputChange('mobileNumber', text)}
                  keyboardType="phone-pad"
                  placeholder="+255 XXX XXX XXX"
                />
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.label}>Anwani</Text>
                <TextInput
                  style={[styles.input, styles.textArea]}
                  value={editForm.address || ''}
                  onChangeText={(text) => handleInputChange('address', text)}
                  multiline
                  numberOfLines={3}
                  placeholder="Ingiza anwani"
                />
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.label}>Wajibu</Text>
                <TextInput
                  style={styles.input}
                  value={editForm.role || ''}
                  onChangeText={(text) => handleInputChange('role', text)}
                  placeholder="Ingiza wajibu"
                />
              </View>

              <TouchableOpacity 
                style={styles.saveEditButton} 
                onPress={handleUpdateProfile}
                activeOpacity={0.8}
              >
                <Text style={styles.saveEditButtonText}>Hifadhi Mabadiliko</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* Statistics */}
        <View style={styles.statsCard}>
          <Text style={styles.statsTitle}>Takwimu Zangu</Text>
          
          <View style={styles.statsGrid}>
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>{stats.works}</Text>
              <Text style={styles.statLabel}>Kazi</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>{stats.visits}</Text>
              <Text style={styles.statLabel}>Ziara</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>{stats.sales}</Text>
              <Text style={styles.statLabel}>Mauzo</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>{stats.prayers}</Text>
              <Text style={styles.statLabel}>Maombi</Text>
            </View>
          </View>

          <View style={styles.totalSalesContainer}>
            <Text style={styles.totalSalesLabel}>Jumla ya Mauzo</Text>
            <Text style={styles.totalSalesAmount}>
              TSh {stats.totalSales.toLocaleString()}
            </Text>
          </View>
        </View>

        {/* Logout Button */}
        <TouchableOpacity 
          style={styles.logoutButton} 
          onPress={handleLogout}
          activeOpacity={0.8}
        >
          <Ionicons name="log-out-outline" size={24} color="#fff" />
          <Text style={styles.logoutButtonText}>ONDOKA</Text>
        </TouchableOpacity>

        {/* Footer Space */}
        <View style={styles.footer} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: colors.textLight,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background,
    padding: 20,
  },
  errorText: {
    marginTop: 12,
    fontSize: 16,
    color: colors.error,
    textAlign: 'center',
  },
  retryButton: {
    marginTop: 16,
    paddingVertical: 10,
    paddingHorizontal: 20,
    backgroundColor: colors.primary,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  header: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    position: 'relative',
  },
  backButton: {
    position: 'absolute',
    left: 15,
    zIndex: 10,
    padding: 5,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: colors.primary,
    textAlign: 'center',
    flex: 1,
  },
  profileCard: {
    backgroundColor: '#fff',
    margin: 16,
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  profileImageContainer: {
    alignItems: 'center',
    marginBottom: 16,
    position: 'relative',
  },
  profileImage: {
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 3,
    borderColor: colors.primary,
  },
  profileImagePlaceholder: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: colors.primary + '20',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: colors.primary,
  },
  profileImagePlaceholderText: {
    fontSize: 48,
    fontWeight: 'bold',
    color: colors.primary,
  },
  changePhotoButton: {
    position: 'absolute',
    bottom: 0,
    right: '35%',
    backgroundColor: colors.primary,
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#fff',
  },
  profileName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.text,
    textAlign: 'center',
    marginBottom: 4,
  },
  profileRole: {
    fontSize: 16,
    color: colors.primary,
    textAlign: 'center',
    marginBottom: 16,
    fontWeight: '500',
  },
  profileInfo: {
    marginBottom: 20,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    paddingHorizontal: 8,
  },
  infoText: {
    marginLeft: 12,
    fontSize: 15,
    color: colors.text,
    flex: 1,
  },
  editButton: {
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 8,
    gap: 8,
  },
  editButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  editForm: {
    marginTop: 16,
    position: 'relative',
  },
  cancelEdit: {
    position: 'absolute',
    right: 0,
    top: -40,
    zIndex: 1,
  },
  inputContainer: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    color: colors.textLight,
    marginBottom: 6,
    fontWeight: '500',
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    color: colors.text,
    backgroundColor: '#f9f9f9',
  },
  textArea: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  saveEditButton: {
    backgroundColor: colors.success,
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 8,
  },
  saveEditButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  statsCard: {
    backgroundColor: '#fff',
    margin: 16,
    marginTop: 0,
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  statsTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.text,
    marginBottom: 16,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  statItem: {
    width: '23%',
    alignItems: 'center',
    backgroundColor: colors.background,
    paddingVertical: 12,
    borderRadius: 8,
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.primary,
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: colors.textLight,
    textAlign: 'center',
  },
  totalSalesContainer: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 16,
    alignItems: 'center',
  },
  totalSalesLabel: {
    fontSize: 14,
    color: colors.textLight,
    marginBottom: 4,
  },
  totalSalesAmount: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.success,
  },
  logoutButton: {
    backgroundColor: colors.error,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    margin: 16,
    marginTop: 0,
    paddingVertical: 14,
    borderRadius: 8,
    gap: 8,
  },
  logoutButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  footer: {
    height: 20,
  },
});