import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Modal,
  Platform,
  RefreshControl,
  Animated,
  Share,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Sharing from 'expo-sharing';

// Import storage functions
import { 
  getUser, 
  logout,
  getSales,
  getVisits,
  getPrayers,
  getFreeBooks,
  getFollowUps,
  getWorks,
  getAllData,
  exportToPDF,
} from '../../../utils/storage';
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

interface Sale {
  id: string;
  groupName: string;
  quantity: number;
  pricePerBook: number;
  total: number;
  date: string;
  workId?: string | null;
}

interface Visit {
  id: string;
  area: string;
  houseNumber?: string;
  peopleCount: number;
  date: string;
  contacts?: any[];
  notes?: string;
}

interface Prayer {
  id: string;
  name: string;
  request: string;
  date: string;
  status?: string;
}

interface FreeBook {
  id: string;
  bookName: string;
  quantity: number;
  recipientName?: string;
  recipientArea?: string;
  response?: string;
  date: string;
  notes?: string;
  distributed: boolean;
}

interface FollowUp {
  id: string;
  name: string;
  phone: string;
  area: string;
  response: string;
  progress: string;
  returned: boolean;
  lastContact: string;
  notes?: string;
}

interface Work {
  id: string;
  title: string;
  date: string;
}

type ReportPeriod = 'week' | 'month' | 'quarter' | 'year' | 'all';

export default function DashboardScreen() {
  // State variables
  const [user, setUser] = useState<User | null>(null);
  const [sales, setSales] = useState<Sale[]>([]);
  const [visits, setVisits] = useState<Visit[]>([]);
  const [prayers, setPrayers] = useState<Prayer[]>([]);
  const [freeBooks, setFreeBooks] = useState<FreeBook[]>([]);
  const [followUps, setFollowUps] = useState<FollowUp[]>([]);
  const [works, setWorks] = useState<Work[]>([]);
  
  const [showMenu, setShowMenu] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);
  const [showPeriodModal, setShowPeriodModal] = useState(false);
  const [selectedPeriod, setSelectedPeriod] = useState<ReportPeriod>('all');
  const [refreshing, setRefreshing] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  
  // Animation
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scrollViewRef = useRef<ScrollView>(null);

  // Load data on component mount
  useEffect(() => {
    loadAllData();
    startAnimation();
  }, []);

  const startAnimation = () => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 800,
      useNativeDriver: true,
    }).start();
  };

  // Load all data from storage
  const loadAllData = async () => {
    try {
      setIsLoading(true);
      const [userData, salesData, visitsData, prayersData, freeBooksData, followUpsData, worksData] = await Promise.all([
        getUser(),
        getSales(),
        getVisits(),
        getPrayers(),
        getFreeBooks(),
        getFollowUps(),
        getWorks()
      ]);
      
      setUser(userData);
      setSales(salesData);
      setVisits(visitsData);
      setPrayers(prayersData);
      setFreeBooks(freeBooksData);
      setFollowUps(followUpsData);
      setWorks(worksData);
    } catch (error) {
      console.error('Error loading dashboard data:', error);
      Alert.alert('Hitilafu', 'Imeshindwa kupakia data');
    } finally {
      setIsLoading(false);
    }
  };

  // Handle pull-to-refresh
  const onRefresh = async () => {
    setRefreshing(true);
    await loadAllData();
    setRefreshing(false);
  };

  // Handle logout
  const handleLogout = () => {
    setShowMenu(false);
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
              setIsLoading(true);
              await logout();
              router.replace('/(auth)/login');
            } catch (error) {
              Alert.alert('Hitilafu', 'Imeshindwa kutoka');
            } finally {
              setIsLoading(false);
            }
          },
        },
      ]
    );
  };

  // Handle navigation
  const handleNavigation = (route: string) => {
    setShowMenu(false);
    router.push(route);
  };

  // Get user initial
  const getUserInitial = (): string => {
    if (user?.fullName) {
      return user.fullName.charAt(0).toUpperCase();
    }
    return 'U';
  };

  // Filter data by date period
  const filterDataByPeriod = <T extends { date: string }>(data: T[]): T[] => {
    if (selectedPeriod === 'all') return data;
    
    const now = new Date();
    const startDate = new Date();
    
    switch (selectedPeriod) {
      case 'week':
        startDate.setDate(now.getDate() - 7);
        break;
      case 'month':
        startDate.setMonth(now.getMonth() - 1);
        break;
      case 'quarter':
        startDate.setMonth(now.getMonth() - 3);
        break;
      case 'year':
        startDate.setFullYear(now.getFullYear() - 1);
        break;
    }
    
    return data.filter(item => new Date(item.date) >= startDate);
  };

  // Filter all data by selected period
  const filteredSales = filterDataByPeriod(sales);
  const filteredVisits = filterDataByPeriod(visits);
  const filteredPrayers = filterDataByPeriod(prayers);
  const filteredFreeBooks = filterDataByPeriod(freeBooks);
  const filteredFollowUps = filterDataByPeriod(followUps);
  const filteredWorks = filterDataByPeriod(works);

  // Calculate statistics based on filtered data
  const totalSales = filteredSales.reduce((sum, sale) => sum + sale.total, 0);
  const totalSalesCount = filteredSales.length;
  
  const totalVisits = filteredVisits.length;
  const totalPeople = filteredVisits.reduce((sum, visit) => sum + visit.peopleCount, 0);
  
  const totalPrayers = filteredPrayers.length;
  const answeredPrayers = filteredPrayers.filter(p => p.status === 'Amejibiwa').length;
  
  const totalFreeBooks = filteredFreeBooks.reduce((sum, book) => sum + book.quantity, 0);
  const distributedBooks = filteredFreeBooks.filter(b => b.distributed).reduce((sum, book) => sum + book.quantity, 0);
  
  const activeFollowUps = filteredFollowUps.filter(f => !f.returned).length;
  const returnedFollowUps = filteredFollowUps.filter(f => f.returned).length;
  
  const totalWorks = filteredWorks.length;

  // Get recent items (last 3 from filtered data)
  const recentSales = [...filteredSales].sort((a, b) => 
    new Date(b.date).getTime() - new Date(a.date).getTime()
  ).slice(0, 3);

  const recentVisits = [...filteredVisits].sort((a, b) => 
    new Date(b.date).getTime() - new Date(a.date).getTime()
  ).slice(0, 3);

  const recentPrayers = [...filteredPrayers].sort((a, b) => 
    new Date(b.date).getTime() - new Date(a.date).getTime()
  ).slice(0, 3);

  const recentFreeBooks = [...filteredFreeBooks].sort((a, b) => 
    new Date(b.date).getTime() - new Date(a.date).getTime()
  ).slice(0, 3);

  // Get period display text
  const getPeriodText = (): string => {
    switch (selectedPeriod) {
      case 'week': return 'Wiki Hii';
      case 'month': return 'Mwezi Huu';
      case 'quarter': return 'Robo Mwaka';
      case 'year': return 'Mwaka Huu';
      case 'all': return 'Tangu Mwanzo';
    }
  };

  // Export to PDF with period filter
  const handleExportToPDF = async () => {
    try {
      setShowPeriodModal(false);
      setShowExportModal(false);
      
      Alert.alert('Tafadhali subiri', `Inaandaa ripoti ya ${getPeriodText()}...`);
      
      // Get all data
      const allData = await getAllData();
      
      if (!allData) {
        Alert.alert('Hitilafu', 'Hakuna data ya kuexport');
        return;
      }
      
      // Filter data by period
      const filteredData = {
        ...allData,
        sales: filterDataByPeriod(allData.sales || []),
        visits: filterDataByPeriod(allData.visits || []),
        prayers: filterDataByPeriod(allData.prayers || []),
        freeBooks: filterDataByPeriod(allData.freeBooks || []),
        followUps: filterDataByPeriod(allData.followUps || []),
        works: filterDataByPeriod(allData.works || []),
        period: selectedPeriod,
        periodText: getPeriodText()
      };
      
      // Call the export function with filtered data
      const pdfUri = await exportToPDF(filteredData, user);
      
      // Check if we can share the file
      const canShare = await Sharing.isAvailableAsync();
      
      Alert.alert(
        'Naibu',
        `Ripoti ya ${getPeriodText()} imeundwa`,
        [
          {
            text: 'Fungua / Tuma',
            onPress: async () => {
              if (canShare) {
                try {
                  await Sharing.shareAsync(pdfUri, {
                    mimeType: 'application/pdf',
                    dialogTitle: 'Fungua PDF',
                  });
                } catch (shareError) {
                  console.log('Share error:', shareError);
                  Alert.alert('Hitilafu', 'Imeshindwa kufungua faili');
                }
              } else {
                Alert.alert('Hitilafu', 'Hauwezi kushiriki faili kwenye kifaa hiki');
              }
            }
          },
          { text: 'Sawa', style: 'cancel' }
        ]
      );
    } catch (error) {
      console.error('Error exporting to PDF:', error);
      Alert.alert('Hitilafu', 'Imeshindwa kuunda ripoti ya PDF');
    }
  };

  // Share report as text with period filter
  const shareReport = async () => {
    try {
      let summary = `📊 DASHIBODI - RIPOTI ${getPeriodText().toUpperCase()}\n\n`;
      summary += `Tarehe: ${new Date().toLocaleDateString('sw-TZ')}\n`;
      summary += `Mtumiaji: ${user?.fullName || 'Hakuna'}\n`;
      summary += `Kipindi: ${getPeriodText()}\n\n`;
      
      summary += `📈 MUHTASARI WA SHUGHULI:\n`;
      summary += `• Mauzo: TSh ${totalSales.toLocaleString()} (Miamala: ${totalSalesCount})\n`;
      summary += `• Ziara: ${totalVisits} (Watu: ${totalPeople})\n`;
      summary += `• Maombi: ${totalPrayers} (Yamejibiwa: ${answeredPrayers})\n`;
      summary += `• Vitabu Bure: ${totalFreeBooks} (Vimetolewa: ${distributedBooks})\n`;
      summary += `• Wafuatiliaji: ${followUps.length} (Wanaofuatiliwa: ${activeFollowUps})\n`;
      summary += `• Kazi: ${totalWorks}\n\n`;
      
      if (recentSales.length > 0) {
        summary += `💰 MAUZO (3 ya mwisho):\n`;
        recentSales.forEach(item => {
          summary += `• ${item.groupName}: ${item.quantity} vitabu @ TSh ${item.pricePerBook.toLocaleString()} = TSh ${item.total.toLocaleString()} (${item.date})\n`;
        });
        summary += `\n`;
      }
      
      if (recentVisits.length > 0) {
        summary += `🏠 ZIARA (3 ya mwisho):\n`;
        recentVisits.forEach(item => {
          summary += `• ${item.area}${item.houseNumber ? ` #${item.houseNumber}` : ''}: ${item.peopleCount} watu (${item.date})\n`;
        });
        summary += `\n`;
      }
      
      if (recentPrayers.length > 0) {
        summary += `🙏 MAOMBI (3 ya mwisho):\n`;
        recentPrayers.forEach(item => {
          summary += `• ${item.name}: ${item.request} - ${item.status || 'Hajajibiwa'} (${item.date})\n`;
        });
      }
      
      await Share.share({
        message: summary,
        title: `Ripoti ya Dashibodi - ${getPeriodText()}`,
      });
      
      setShowPeriodModal(false);
      setShowExportModal(false);
    } catch (error) {
      console.error('Error sharing:', error);
      Alert.alert('Hitilafu', 'Imeshindwa kushiriki ripoti');
    }
  };

  // Render navigation container with all items
  const renderNavigationContainer = () => (
    <View style={styles.navigationContainer}>
      <View style={styles.navigationHeader}>
        <Ionicons name="apps-outline" size={20} color={colors.primary} />
        <Text style={styles.navigationTitle}>Urambazaji</Text>
      </View>
      
      <ScrollView 
        horizontal 
        showsHorizontalScrollIndicator={false}
        style={styles.navigationScroll}
        contentContainerStyle={styles.navigationContent}
      >
        {/* Dashboard */}
        <TouchableOpacity 
          style={styles.navItem}
          onPress={() => router.push('/(app)/dashboard')}
        >
          <View style={[styles.navIcon, { backgroundColor: '#4CAF50' }]}>
            <Ionicons name="home" size={24} color="#fff" />
          </View>
          <Text style={styles.navText}>Dashibodi</Text>
        </TouchableOpacity>

        {/* Sales */}
        <TouchableOpacity 
          style={styles.navItem}
          onPress={() => router.push('/(app)/sales')}
        >
          <View style={[styles.navIcon, { backgroundColor: '#FF9800' }]}>
            <Ionicons name="cash" size={24} color="#fff" />
          </View>
          <Text style={styles.navText}>Mauzo</Text>
        </TouchableOpacity>

        {/* Visits */}
        <TouchableOpacity 
          style={styles.navItem}
          onPress={() => router.push('/(app)/visits')}
        >
          <View style={[styles.navIcon, { backgroundColor: '#2196F3' }]}>
            <Ionicons name="location" size={24} color="#fff" />
          </View>
          <Text style={styles.navText}>Ziara</Text>
        </TouchableOpacity>

        {/* Prayers */}
        <TouchableOpacity 
          style={styles.navItem}
          onPress={() => router.push('/(app)/prayers')}
        >
          <View style={[styles.navIcon, { backgroundColor: '#9C27B0' }]}>
            <Ionicons name="heart" size={24} color="#fff" />
          </View>
          <Text style={styles.navText}>Maombi</Text>
        </TouchableOpacity>

        {/* Free Books */}
        <TouchableOpacity 
          style={styles.navItem}
          onPress={() => router.push('/(app)/freebooks')}
        >
          <View style={[styles.navIcon, { backgroundColor: '#795548' }]}>
            <Ionicons name="book" size={24} color="#fff" />
          </View>
          <Text style={styles.navText}>Vitabu</Text>
        </TouchableOpacity>

        {/* Follow Ups */}
        <TouchableOpacity 
          style={styles.navItem}
          onPress={() => router.push('/(app)/followup')}
        >
          <View style={[styles.navIcon, { backgroundColor: '#00BCD4' }]}>
            <Ionicons name="people" size={24} color="#fff" />
          </View>
          <Text style={styles.navText}>Wafuatiliaji</Text>
        </TouchableOpacity>

        {/* Analytics */}
        <TouchableOpacity 
          style={styles.navItem}
          onPress={() => router.push('/(app)/analytics')}
        >
          <View style={[styles.navIcon, { backgroundColor: '#E91E63' }]}>
            <Ionicons name="stats-chart" size={24} color="#fff" />
          </View>
          <Text style={styles.navText}>Takwimu</Text>
        </TouchableOpacity>

        {/* Works */}
        <TouchableOpacity 
          style={styles.navItem}
          onPress={() => router.push('/(app)/followup')}
        >
          <View style={[styles.navIcon, { backgroundColor: '#607D8B' }]}>
            <Ionicons name="briefcase" size={24} color="#fff" />
          </View>
          <Text style={styles.navText}>Kazi</Text>
        </TouchableOpacity>

        {/* Profile */}
        <TouchableOpacity 
          style={styles.navItem}
          onPress={() => router.push('/(app)/profile')}
        >
          <View style={[styles.navIcon, { backgroundColor: '#3F51B5' }]}>
            <Ionicons name="person" size={24} color="#fff" />
          </View>
          <Text style={styles.navText}>Wasifu</Text>
        </TouchableOpacity>

        {/* Settings */}
        <TouchableOpacity 
          style={styles.navItem}
          onPress={() => router.push('/(app)/settings')}
        >
          <View style={[styles.navIcon, { backgroundColor: '#9E9E9E' }]}>
            <Ionicons name="settings" size={24} color="#fff" />
          </View>
          <Text style={styles.navText}>Mipangilio</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );

  // Render menu modal
  const renderMenuModal = () => (
    <Modal
      visible={showMenu}
      transparent
      animationType="fade"
      onRequestClose={() => setShowMenu(false)}
    >
      <TouchableOpacity 
        style={styles.modalOverlay}
        activeOpacity={1}
        onPress={() => setShowMenu(false)}
      >
        <View style={styles.menuContainer}>
          <View style={styles.menuHeader}>
            <Ionicons name="person-circle" size={40} color={colors.primary} />
            <View style={styles.menuUserInfo}>
              <Text style={styles.menuUserName}>{user?.fullName || 'Mtumiaji'}</Text>
              <Text style={styles.menuUserEmail}>{user?.email || 'Hakuna barua pepe'}</Text>
            </View>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            <TouchableOpacity 
              style={styles.menuItem}
              onPress={() => handleNavigation('/(app)/dashboard')}
            >
              <Ionicons name="home-outline" size={24} color={colors.primary} />
              <Text style={styles.menuText}>Dashibodi</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.menuItem}
              onPress={() => handleNavigation('/(app)/profile')}
            >
              <Ionicons name="person-outline" size={24} color={colors.primary} />
              <Text style={styles.menuText}>Wasifu</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.menuItem}
              onPress={() => handleNavigation('/(app)/settings')}
            >
              <Ionicons name="settings-outline" size={24} color={colors.primary} />
              <Text style={styles.menuText}>Mipangilio</Text>
            </TouchableOpacity>

            <View style={styles.menuDivider} />

            <TouchableOpacity 
              style={styles.menuItem}
              onPress={() => handleNavigation('/(app)/sales')}
            >
              <Ionicons name="cash-outline" size={24} color="#FF9800" />
              <Text style={styles.menuText}>Mauzo</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.menuItem}
              onPress={() => handleNavigation('/(app)/visits')}
            >
              <Ionicons name="location-outline" size={24} color="#2196F3" />
              <Text style={styles.menuText}>Ziara</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.menuItem}
              onPress={() => handleNavigation('/(app)/prayers')}
            >
              <Ionicons name="heart-outline" size={24} color="#9C27B0" />
              <Text style={styles.menuText}>Maombi</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.menuItem}
              onPress={() => handleNavigation('/(app)/freebooks')}
            >
              <Ionicons name="book-outline" size={24} color="#795548" />
              <Text style={styles.menuText}>Vitabu Bure</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.menuItem}
              onPress={() => handleNavigation('/(app)/followup')}
            >
              <Ionicons name="people-outline" size={24} color="#00BCD4" />
              <Text style={styles.menuText}>Wafuatiliaji</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.menuItem}
              onPress={() => handleNavigation('/(app)/analytics')}
            >
              <Ionicons name="stats-chart-outline" size={24} color="#E91E63" />
              <Text style={styles.menuText}>Takwimu</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.menuItem}
              onPress={() => handleNavigation('/(app)/followup')}
            >
              <Ionicons name="briefcase-outline" size={24} color="#607D8B" />
              <Text style={styles.menuText}>Kazi</Text>
            </TouchableOpacity>

            <View style={styles.menuDivider} />

            <TouchableOpacity 
              style={[styles.menuItem, styles.logoutMenuItem]}
              onPress={handleLogout}
            >
              <Ionicons name="log-out-outline" size={24} color={colors.error} />
              <Text style={[styles.menuText, styles.logoutText]}>Toka</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </TouchableOpacity>
    </Modal>
  );

  // Render period selection modal
  const renderPeriodModal = () => (
    <Modal
      visible={showPeriodModal}
      transparent
      animationType="slide"
      onRequestClose={() => setShowPeriodModal(false)}
    >
      <TouchableOpacity 
        style={styles.modalOverlay}
        activeOpacity={1}
        onPress={() => setShowPeriodModal(false)}
      >
        <View style={styles.modalContent}>
          <Text style={styles.modalTitle}>Chagua Kipindi cha Ripoti</Text>
          
          <TouchableOpacity
            style={[styles.periodOption, selectedPeriod === 'week' && styles.periodOptionSelected]}
            onPress={() => {
              setSelectedPeriod('week');
              setShowPeriodModal(false);
              setTimeout(() => handleExportToPDF(), 300);
            }}
          >
            <Ionicons name="calendar-outline" size={24} color={selectedPeriod === 'week' ? '#fff' : colors.primary} />
            <Text style={[styles.periodOptionText, selectedPeriod === 'week' && styles.periodOptionTextSelected]}>
              Wiki Hii
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.periodOption, selectedPeriod === 'month' && styles.periodOptionSelected]}
            onPress={() => {
              setSelectedPeriod('month');
              setShowPeriodModal(false);
              setTimeout(() => handleExportToPDF(), 300);
            }}
          >
            <Ionicons name="calendar-outline" size={24} color={selectedPeriod === 'month' ? '#fff' : colors.primary} />
            <Text style={[styles.periodOptionText, selectedPeriod === 'month' && styles.periodOptionTextSelected]}>
              Mwezi Huu
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.periodOption, selectedPeriod === 'quarter' && styles.periodOptionSelected]}
            onPress={() => {
              setSelectedPeriod('quarter');
              setShowPeriodModal(false);
              setTimeout(() => handleExportToPDF(), 300);
            }}
          >
            <Ionicons name="calendar-outline" size={24} color={selectedPeriod === 'quarter' ? '#fff' : colors.primary} />
            <Text style={[styles.periodOptionText, selectedPeriod === 'quarter' && styles.periodOptionTextSelected]}>
              Robo Mwaka
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.periodOption, selectedPeriod === 'year' && styles.periodOptionSelected]}
            onPress={() => {
              setSelectedPeriod('year');
              setShowPeriodModal(false);
              setTimeout(() => handleExportToPDF(), 300);
            }}
          >
            <Ionicons name="calendar-outline" size={24} color={selectedPeriod === 'year' ? '#fff' : colors.primary} />
            <Text style={[styles.periodOptionText, selectedPeriod === 'year' && styles.periodOptionTextSelected]}>
              Mwaka Huu
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.periodOption, selectedPeriod === 'all' && styles.periodOptionSelected]}
            onPress={() => {
              setSelectedPeriod('all');
              setShowPeriodModal(false);
              setTimeout(() => handleExportToPDF(), 300);
            }}
          >
            <Ionicons name="infinite-outline" size={24} color={selectedPeriod === 'all' ? '#fff' : colors.primary} />
            <Text style={[styles.periodOptionText, selectedPeriod === 'all' && styles.periodOptionTextSelected]}>
              Tangu Mwanzo
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.modalButton, styles.modalCancelButton, { marginTop: 15 }]}
            onPress={() => setShowPeriodModal(false)}
          >
            <Text style={styles.modalCancelText}>Funga</Text>
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    </Modal>
  );

  // Render export modal
  const renderExportModal = () => (
    <Modal
      visible={showExportModal}
      transparent
      animationType="slide"
      onRequestClose={() => setShowExportModal(false)}
    >
      <TouchableOpacity 
        style={styles.modalOverlay}
        activeOpacity={1}
        onPress={() => setShowExportModal(false)}
      >
        <View style={styles.modalContent}>
          <Text style={styles.modalTitle}>Hamisha Ripoti</Text>
          
          <TouchableOpacity
            style={styles.exportOption}
            onPress={() => {
              setShowExportModal(false);
              setShowPeriodModal(true);
            }}
          >
            <Ionicons name="document-text-outline" size={24} color={colors.primary} />
            <Text style={styles.exportOptionText}>Hamisha kwenye PDF</Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={styles.exportOption}
            onPress={() => {
              setShowExportModal(false);
              setShowPeriodModal(true);
            }}
          >
            <Ionicons name="share-social-outline" size={24} color={colors.primary} />
            <Text style={styles.exportOptionText}>Shiriki ripoti</Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={[styles.modalButton, styles.modalCancelButton, { marginTop: 15 }]}
            onPress={() => setShowExportModal(false)}
          >
            <Text style={styles.modalCancelText}>Funga</Text>
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    </Modal>
  );

  // Render stat card
  const renderStatCard = (title: string, value: string | number, icon: string, color: string, onPress?: () => void) => (
    <TouchableOpacity 
      style={[styles.statCard, { backgroundColor: color }]}
      onPress={onPress}
      activeOpacity={0.8}
    >
      <Ionicons name={icon as any} size={32} color="#fff" />
      <Text style={styles.statNumber}>{value}</Text>
      <Text style={styles.statLabel}>{title}</Text>
    </TouchableOpacity>
  );

  // Render recent item
  const renderRecentItem = (item: any, icon: string, title: string, subtitle: string) => (
    <View key={item.id} style={styles.recentItem}>
      <View style={styles.itemIcon}>
        <Ionicons name={icon as any} size={24} color={colors.primary} />
      </View>
      <View style={styles.itemInfo}>
        <Text style={styles.itemTitle}>{title}</Text>
        <Text style={styles.itemSubtitle}>{subtitle}</Text>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => setShowMenu(true)}>
          <Ionicons name="menu-outline" size={28} color="#fff" />
        </TouchableOpacity>
        
        <Text style={styles.headerTitle}>DASHIBODI</Text>
        
        <View style={styles.headerRight}>
          <TouchableOpacity onPress={() => setShowExportModal(true)} style={styles.exportButton}>
            <Ionicons name="download-outline" size={24} color="#fff" />
          </TouchableOpacity>
          
          <TouchableOpacity onPress={() => router.push('/(app)/profile')}>
            <View style={styles.profileCircle}>
              <Text style={styles.profileInitial}>{getUserInitial()}</Text>
            </View>
          </TouchableOpacity>
        </View>
      </View>

      {/* Navigation Container */}
      {renderNavigationContainer()}

      {/* Menu Modal */}
      {renderMenuModal()}

      {/* Export Modal */}
      {renderExportModal()}

      {/* Period Modal */}
      {renderPeriodModal()}

      {/* Period Indicator */}
      <View style={styles.periodIndicator}>
        <Ionicons name="calendar" size={16} color={colors.primary} />
        <Text style={styles.periodText}>Kipindi: {getPeriodText()}</Text>
      </View>

      {/* Main Content */}
      <ScrollView
        ref={scrollViewRef}
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[colors.primary]}
          />
        }
      >
        {/* Greeting */}
        <Animated.View style={[styles.greetingContainer, { opacity: fadeAnim }]}>
          <Text style={styles.greeting}>Habari,</Text>
          <Text style={styles.userName}>{user?.fullName?.split(' ')[0] || 'Mtumiaji'}</Text>
        </Animated.View>

        {/* Stats Cards - First Row */}
        <View style={styles.statsRow}>
          {renderStatCard('Mauzo', `TSh ${(totalSales / 1000).toFixed(0)}K`, 'cash', '#4CAF50', () => router.push('/(app)/sales'))}
          {renderStatCard('Ziara', totalVisits, 'location', '#2196F3', () => router.push('/(app)/visits'))}
        </View>

        {/* Stats Cards - Second Row */}
        <View style={styles.statsRow}>
          {renderStatCard('Maombi', totalPrayers, 'heart', '#9C27B0', () => router.push('/(app)/prayers'))}
          {renderStatCard('Vitabu', totalFreeBooks, 'book', '#FF9800', () => router.push('/(app)/freebooks'))}
        </View>

        {/* Stats Cards - Third Row */}
        <View style={styles.statsRow}>
          {renderStatCard('Wafuatiliaji', followUps.length, 'people', '#00BCD4', () => router.push('/(app)/followup'))}
          {renderStatCard('Kazi', totalWorks, 'briefcase', '#795548', () => router.push('/(app)/followup'))}
        </View>

        {/* Quick Stats */}
        <View style={styles.quickStatsContainer}>
          <View style={styles.quickStatItem}>
            <Text style={styles.quickStatValue}>{totalPeople}</Text>
            <Text style={styles.quickStatLabel}>Watu</Text>
          </View>
          <View style={styles.quickStatDivider} />
          <View style={styles.quickStatItem}>
            <Text style={styles.quickStatValue}>{answeredPrayers}</Text>
            <Text style={styles.quickStatLabel}>Majibu</Text>
          </View>
          <View style={styles.quickStatDivider} />
          <View style={styles.quickStatItem}>
            <Text style={styles.quickStatValue}>{distributedBooks}</Text>
            <Text style={styles.quickStatLabel}>Vitabu</Text>
          </View>
        </View>

        {/* Recent Sales */}
        {recentSales.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Mauzo ya Hivi Karibuni</Text>
              <TouchableOpacity onPress={() => router.push('/(app)/sales')}>
                <Text style={styles.seeAllText}>Ona Zote</Text>
              </TouchableOpacity>
            </View>
            {recentSales.map(item => renderRecentItem(
              item,
              'cash-outline',
              item.groupName,
              `${item.quantity} vitabu · TSh ${item.total.toLocaleString()}`
            ))}
          </View>
        )}

        {/* Recent Visits */}
        {recentVisits.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Ziara za Hivi Karibuni</Text>
              <TouchableOpacity onPress={() => router.push('/(app)/visits')}>
                <Text style={styles.seeAllText}>Ona Zote</Text>
              </TouchableOpacity>
            </View>
            {recentVisits.map(item => renderRecentItem(
              item,
              'location-outline',
              item.area,
              `${item.peopleCount} watu`
            ))}
          </View>
        )}

        {/* Recent Prayers */}
        {recentPrayers.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Maombi ya Hivi Karibuni</Text>
              <TouchableOpacity onPress={() => router.push('/(app)/prayers')}>
                <Text style={styles.seeAllText}>Ona Zote</Text>
              </TouchableOpacity>
            </View>
            {recentPrayers.map(item => (
              <View key={item.id} style={styles.recentItem}>
                <View style={styles.itemIcon}>
                  <Ionicons name="heart-outline" size={24} color={colors.primary} />
                </View>
                <View style={styles.itemInfo}>
                  <Text style={styles.itemTitle}>{item.name}</Text>
                  <Text style={styles.itemSubtitle}>{item.request.substring(0, 30)}...</Text>
                </View>
                <View style={[
                  styles.statusBadge,
                  item.status === 'Amejibiwa' ? styles.statusAnswered : styles.statusPending
                ]}>
                  <Text style={styles.statusText}>
                    {item.status === 'Amejibiwa' ? 'Ndiyo' : 'Hapana'}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Quick Actions */}
        <View style={styles.quickActions}>
          <Text style={styles.sectionTitle}>Vitendo vya Haraka</Text>
          <View style={styles.actionButtons}>
            <TouchableOpacity style={styles.actionButton} onPress={() => router.push('/(app)/visits')}>
              <Ionicons name="add-circle" size={40} color={colors.primary} />
              <Text style={styles.actionText}>Ziara</Text>
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.actionButton} onPress={() => router.push('/(app)/sales')}>
              <Ionicons name="add-circle" size={40} color={colors.primary} />
              <Text style={styles.actionText}>Mauzo</Text>
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.actionButton} onPress={() => router.push('/(app)/prayers')}>
              <Ionicons name="add-circle" size={40} color={colors.primary} />
              <Text style={styles.actionText}>Ombi</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Loading indicator */}
        {isLoading && (
          <View style={styles.loadingContainer}>
            <Text style={styles.loadingText}>Inapakia...</Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    backgroundColor: colors.primary,
    paddingHorizontal: 15,
    paddingTop: Platform.OS === 'ios' ? 50 : 15,
    paddingBottom: 15,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  headerTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  exportButton: {
    marginRight: 15,
  },
  profileCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#fff',
  },
  profileInitial: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  // Navigation Container Styles
  navigationContainer: {
    backgroundColor: colors.surface,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  navigationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 15,
    marginBottom: 10,
  },
  navigationTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
    marginLeft: 6,
  },
  navigationScroll: {
    flexGrow: 0,
  },
  navigationContent: {
    paddingHorizontal: 15,
    gap: 15,
  },
  navItem: {
    alignItems: 'center',
    width: 70,
  },
  navIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 5,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
  },
  navText: {
    fontSize: 11,
    color: colors.text,
    textAlign: 'center',
  },
  periodIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  periodText: {
    marginLeft: 8,
    fontSize: 14,
    color: colors.primary,
    fontWeight: '500',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 15,
    paddingBottom: 30,
  },
  greetingContainer: {
    marginBottom: 20,
  },
  greeting: {
    fontSize: 16,
    color: colors.textLight,
  },
  userName: {
    fontSize: 28,
    fontWeight: 'bold',
    color: colors.text,
    marginTop: 2,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  statCard: {
    width: '48%',
    padding: 20,
    borderRadius: 12,
    alignItems: 'center',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  statNumber: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#fff',
    marginTop: 10,
  },
  statLabel: {
    fontSize: 12,
    color: '#fff',
    marginTop: 5,
  },
  quickStatsContainer: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 15,
    marginVertical: 15,
    elevation: 2,
  },
  quickStatItem: {
    flex: 1,
    alignItems: 'center',
  },
  quickStatDivider: {
    width: 1,
    height: 40,
    backgroundColor: colors.border,
  },
  quickStatValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.primary,
  },
  quickStatLabel: {
    fontSize: 11,
    color: colors.textLight,
    marginTop: 2,
  },
  section: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 15,
    marginBottom: 15,
    elevation: 2,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: colors.text,
  },
  seeAllText: {
    color: colors.primary,
    fontSize: 12,
  },
  recentItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  itemIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.background,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  itemInfo: {
    flex: 1,
  },
  itemTitle: {
    fontSize: 15,
    fontWeight: '500',
    color: colors.text,
  },
  itemSubtitle: {
    fontSize: 12,
    color: colors.textLight,
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginLeft: 10,
  },
  statusPending: {
    backgroundColor: colors.warning + '20',
  },
  statusAnswered: {
    backgroundColor: colors.success + '20',
  },
  statusText: {
    fontSize: 10,
    fontWeight: 'bold',
    color: colors.text,
  },
  quickActions: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 15,
    marginTop: 5,
    marginBottom: 20,
    elevation: 2,
  },
  actionButtons: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 15,
  },
  actionButton: {
    alignItems: 'center',
  },
  actionText: {
    fontSize: 12,
    color: colors.text,
    marginTop: 5,
  },
  loadingContainer: {
    padding: 20,
    alignItems: 'center',
  },
  loadingText: {
    color: colors.textLight,
    fontSize: 14,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  menuContainer: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 110 : 70,
    left: 15,
    right: 15,
    backgroundColor: colors.surface,
    borderRadius: 12,
    paddingVertical: 8,
    maxHeight: '70%',
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  menuHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  menuUserInfo: {
    marginLeft: 12,
    flex: 1,
  },
  menuUserName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: colors.text,
  },
  menuUserEmail: {
    fontSize: 12,
    color: colors.textLight,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  menuText: {
    fontSize: 15,
    marginLeft: 12,
    color: colors.text,
  },
  logoutMenuItem: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  logoutText: {
    color: colors.error,
  },
  menuDivider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: 8,
  },
  modalContent: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: colors.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    elevation: 5,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.primary,
    marginBottom: 20,
    textAlign: 'center',
  },
  modalButton: {
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
  },
  modalCancelButton: {
    backgroundColor: colors.error,
  },
  modalCancelText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
  exportOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    marginBottom: 10,
    backgroundColor: colors.background,
  },
  exportOptionText: {
    fontSize: 16,
    color: colors.text,
    marginLeft: 15,
    flex: 1,
  },
  periodOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    marginBottom: 10,
    backgroundColor: colors.background,
  },
  periodOptionSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  periodOptionText: {
    fontSize: 16,
    color: colors.text,
    marginLeft: 15,
    flex: 1,
  },
  periodOptionTextSelected: {
    color: '#fff',
  },
});