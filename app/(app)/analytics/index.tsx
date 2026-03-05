import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  Alert,
  Modal,
  Platform,
  RefreshControl,
  Animated,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

// Import storage functions
import {
  getUser,
  getSales,
  getVisits,
  getPrayers,
  getFreeBooks,
  getFollowUps,
  getWorks,
} from '../../../utils/storage';
import colors from '../../../constants/colors';

const { width } = Dimensions.get('window');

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

type TimeRange = 'week' | 'month' | 'quarter' | 'year' | 'all';

export default function AnalyticsScreen() {
  const [user, setUser] = useState<User | null>(null);
  const [sales, setSales] = useState<Sale[]>([]);
  const [visits, setVisits] = useState<Visit[]>([]);
  const [prayers, setPrayers] = useState<Prayer[]>([]);
  const [freeBooks, setFreeBooks] = useState<FreeBook[]>([]);
  const [followUps, setFollowUps] = useState<FollowUp[]>([]);
  const [works, setWorks] = useState<Work[]>([]);
  
  const [selectedTimeRange, setSelectedTimeRange] = useState<TimeRange>('month');
  const [showTimeRangeModal, setShowTimeRangeModal] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedChart, setSelectedChart] = useState<string | null>(null);
  
  // Animation
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scrollViewRef = useRef<ScrollView>(null);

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
      console.error('Error loading analytics data:', error);
      Alert.alert('Hitilafu', 'Imeshindwa kupakia data');
    } finally {
      setIsLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadAllData();
    setRefreshing(false);
  };

  // Filter data by time range
  const filterDataByTimeRange = <T extends { date: string }>(data: T[]): T[] => {
    if (selectedTimeRange === 'all') return data;
    
    const now = new Date();
    const startDate = new Date();
    
    switch (selectedTimeRange) {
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

  const filteredSales = filterDataByTimeRange(sales);
  const filteredVisits = filterDataByTimeRange(visits);
  const filteredPrayers = filterDataByTimeRange(prayers);
  const filteredFreeBooks = filterDataByTimeRange(freeBooks);
  const filteredFollowUps = filterDataByTimeRange(followUps);
  const filteredWorks = filterDataByTimeRange(works);

  // Calculate statistics
  const totalSales = filteredSales.reduce((sum, sale) => sum + sale.total, 0);
  const totalSalesCount = filteredSales.length;
  const averageSaleValue = totalSalesCount > 0 ? totalSales / totalSalesCount : 0;
  
  const totalVisits = filteredVisits.length;
  const totalPeople = filteredVisits.reduce((sum, visit) => sum + visit.peopleCount, 0);
  const averagePeoplePerVisit = totalVisits > 0 ? totalPeople / totalVisits : 0;
  const totalContacts = filteredVisits.reduce((sum, visit) => sum + (visit.contacts?.length || 0), 0);
  
  const totalPrayers = filteredPrayers.length;
  const answeredPrayers = filteredPrayers.filter(p => p.status === 'Amejibiwa').length;
  const prayerAnswerRate = totalPrayers > 0 ? (answeredPrayers / totalPrayers) * 100 : 0;
  
  const totalFreeBooks = filteredFreeBooks.reduce((sum, book) => sum + book.quantity, 0);
  const distributedBooks = filteredFreeBooks.filter(b => b.distributed).reduce((sum, book) => sum + book.quantity, 0);
  const distributionRate = totalFreeBooks > 0 ? (distributedBooks / totalFreeBooks) * 100 : 0;
  
  const activeFollowUps = filteredFollowUps.filter(f => !f.returned).length;
  const returnedFollowUps = filteredFollowUps.filter(f => f.returned).length;
  const followUpTotal = filteredFollowUps.length;
  
  const totalWorks = filteredWorks.length;

  // Get monthly trend data for line graph
  const getMonthlyTrend = () => {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Ago', 'Sep', 'Okt', 'Nov', 'Des'];
    const last6Months: { month: string; sales: number; visits: number; prayers: number }[] = [];
    
    for (let i = 5; i >= 0; i--) {
      const date = new Date();
      date.setMonth(date.getMonth() - i);
      const monthName = months[date.getMonth()];
      
      const monthSales = filteredSales.filter(s => {
        const saleDate = new Date(s.date);
        return saleDate.getMonth() === date.getMonth() && saleDate.getFullYear() === date.getFullYear();
      }).reduce((sum, s) => sum + s.total, 0);
      
      const monthVisits = filteredVisits.filter(v => {
        const visitDate = new Date(v.date);
        return visitDate.getMonth() === date.getMonth() && visitDate.getFullYear() === date.getFullYear();
      }).length;
      
      const monthPrayers = filteredPrayers.filter(p => {
        const prayerDate = new Date(p.date);
        return prayerDate.getMonth() === date.getMonth() && prayerDate.getFullYear() === date.getFullYear();
      }).length;
      
      last6Months.push({
        month: monthName,
        sales: monthSales,
        visits: monthVisits,
        prayers: monthPrayers
      });
    }
    
    return last6Months;
  };

  const monthlyTrend = getMonthlyTrend();
  const maxMonthlySales = Math.max(...monthlyTrend.map(m => m.sales), 1);
  const maxMonthlyVisits = Math.max(...monthlyTrend.map(m => m.visits), 1);
  const maxMonthlyPrayers = Math.max(...monthlyTrend.map(m => m.prayers), 1);

  // Get top groups for bar graph
  const getTopGroups = () => {
    const groupData: { [key: string]: number } = {};
    filteredSales.forEach(sale => {
      groupData[sale.groupName] = (groupData[sale.groupName] || 0) + sale.total;
    });
    
    return Object.entries(groupData)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([group, amount]) => ({ group, amount }));
  };

  const topGroups = getTopGroups();
  const maxGroupAmount = Math.max(...topGroups.map(g => g.amount), 1);

  // Get top areas for bar graph
  const getTopAreas = () => {
    const areaData: { [key: string]: number } = {};
    filteredVisits.forEach(visit => {
      areaData[visit.area] = (areaData[visit.area] || 0) + 1;
    });
    
    return Object.entries(areaData)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([area, count]) => ({ area, count }));
  };

  const topAreas = getTopAreas();
  const maxAreaVisits = Math.max(...topAreas.map(a => a.count), 1);

  // Get pie chart data
  const prayerPieData = [
    { label: 'Yamejibiwa', value: answeredPrayers, color: '#4CAF50' },
    { label: 'Yanasubiri', value: totalPrayers - answeredPrayers, color: '#FF9800' }
  ];

  const followUpPieData = [
    { label: 'Wanaofuatiliwa', value: activeFollowUps, color: '#2196F3' },
    { label: 'Waliorudi Nyuma', value: returnedFollowUps, color: '#F44336' }
  ];

  const bookPieData = [
    { label: 'Vimetolewa', value: distributedBooks, color: '#4CAF50' },
    { label: 'Hajajatolewa', value: totalFreeBooks - distributedBooks, color: '#FF9800' }
  ];

  const getTimeRangeText = (): string => {
    switch (selectedTimeRange) {
      case 'week': return 'Wiki Hii';
      case 'month': return 'Mwezi Huu';
      case 'quarter': return 'Robo Mwaka';
      case 'year': return 'Mwaka Huu';
      case 'all': return 'Tangu Mwanzo';
    }
  };

  // Render time range modal
  const renderTimeRangeModal = () => (
    <Modal
      visible={showTimeRangeModal}
      transparent
      animationType="slide"
      onRequestClose={() => setShowTimeRangeModal(false)}
    >
      <TouchableOpacity 
        style={styles.modalOverlay}
        activeOpacity={1}
        onPress={() => setShowTimeRangeModal(false)}
      >
        <View style={styles.modalContent}>
          <Text style={styles.modalTitle}>Chagua Kipindi</Text>
          
          {(['week', 'month', 'quarter', 'year', 'all'] as TimeRange[]).map((range) => (
            <TouchableOpacity
              key={range}
              style={[styles.rangeOption, selectedTimeRange === range && styles.rangeOptionSelected]}
              onPress={() => {
                setSelectedTimeRange(range);
                setShowTimeRangeModal(false);
              }}
            >
              <Ionicons 
                name={
                  range === 'week' ? 'calendar-outline' :
                  range === 'month' ? 'calendar-outline' :
                  range === 'quarter' ? 'calendar-outline' :
                  range === 'year' ? 'calendar-outline' : 'infinite-outline'
                } 
                size={24} 
                color={selectedTimeRange === range ? '#fff' : colors.primary} 
              />
              <Text style={[
                styles.rangeOptionText,
                selectedTimeRange === range && styles.rangeOptionTextSelected
              ]}>
                {range === 'week' ? 'Wiki Hii' :
                 range === 'month' ? 'Mwezi Huu' :
                 range === 'quarter' ? 'Robo Mwaka' :
                 range === 'year' ? 'Mwaka Huu' : 'Tangu Mwanzo'}
              </Text>
            </TouchableOpacity>
          ))}

          <TouchableOpacity
            style={[styles.modalButton, styles.modalCancelButton, { marginTop: 15 }]}
            onPress={() => setShowTimeRangeModal(false)}
          >
            <Text style={styles.modalCancelText}>Funga</Text>
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    </Modal>
  );

  // Render pie chart
  const renderPieChart = (data: { label: string; value: number; color: string }[], title: string) => {
    const total = data.reduce((sum, item) => sum + item.value, 0);
    
    return (
      <View style={styles.chartCard}>
        <Text style={styles.chartTitle}>{title}</Text>
        <View style={styles.pieChartContainer}>
          {data.map((item, index) => {
            const percentage = total > 0 ? (item.value / total) * 100 : 0;
            const rotation = index === 0 ? 0 : (data.slice(0, index).reduce((sum, i) => sum + (i.value / total) * 360, 0));
            
            return (
              <View key={index} style={[styles.pieSegment, {
                backgroundColor: item.color,
                transform: [
                  { rotate: `${rotation}deg` },
                  { skewX: `${percentage > 50 ? `${90 - percentage * 1.8}deg` : '0deg'}` }
                ],
                zIndex: data.length - index,
              }]}>
                {percentage > 5 && (
                  <Text style={styles.pieSegmentText}>{Math.round(percentage)}%</Text>
                )}
              </View>
            );
          })}
        </View>
        <View style={styles.pieLegend}>
          {data.map((item, index) => (
            <View key={index} style={styles.pieLegendItem}>
              <View style={[styles.pieLegendColor, { backgroundColor: item.color }]} />
              <Text style={styles.pieLegendText}>
                {item.label}: {item.value} ({total > 0 ? Math.round((item.value / total) * 100) : 0}%)
              </Text>
            </View>
          ))}
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>TAKWIMU</Text>
        <TouchableOpacity onPress={() => setShowTimeRangeModal(true)} style={styles.filterButton}>
          <Ionicons name="filter-outline" size={24} color="#fff" />
        </TouchableOpacity>
      </View>

      {/* Time Range Indicator */}
      <View style={styles.timeRangeIndicator}>
        <Ionicons name="time-outline" size={16} color={colors.primary} />
        <Text style={styles.timeRangeText}>Kipindi: {getTimeRangeText()}</Text>
      </View>

      {/* Time Range Modal */}
      {renderTimeRangeModal()}

      <ScrollView
        ref={scrollViewRef}
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} />
        }
      >
        {/* KPI Summary Cards */}
        <View style={styles.kpiRow}>
          <LinearGradient
            colors={['#4CAF50', '#2E7D32']}
            style={styles.kpiCard}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
          >
            <Text style={styles.kpiValue}>TSh {(totalSales / 1000000).toFixed(1)}M</Text>
            <Text style={styles.kpiLabel}>Jumla ya Mauzo</Text>
          </LinearGradient>

          <LinearGradient
            colors={['#2196F3', '#1565C0']}
            style={styles.kpiCard}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
          >
            <Text style={styles.kpiValue}>{totalPeople}</Text>
            <Text style={styles.kpiLabel}>Watu</Text>
          </LinearGradient>
        </View>

        <View style={styles.kpiRow}>
          <LinearGradient
            colors={['#9C27B0', '#6A1B9A']}
            style={styles.kpiCard}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
          >
            <Text style={styles.kpiValue}>{totalPrayers}</Text>
            <Text style={styles.kpiLabel}>Maombi</Text>
          </LinearGradient>

          <LinearGradient
            colors={['#FF9800', '#F57C00']}
            style={styles.kpiCard}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
          >
            <Text style={styles.kpiValue}>{totalFreeBooks}</Text>
            <Text style={styles.kpiLabel}>Vitabu</Text>
          </LinearGradient>
        </View>

        {/* Line Graph - Monthly Trend */}
        <View style={styles.chartCard}>
          <Text style={styles.chartTitle}>Mwenendo wa Shughuli kwa Miezi</Text>
          <View style={styles.lineGraphContainer}>
            <View style={styles.yAxis}>
              <Text style={styles.axisLabel}>High</Text>
              <Text style={styles.axisLabel}>Med</Text>
              <Text style={styles.axisLabel}>Low</Text>
            </View>
            <View style={styles.graphArea}>
              {/* Grid lines */}
              <View style={styles.gridLine} />
              <View style={[styles.gridLine, { top: '50%' }]} />
              <View style={[styles.gridLine, { top: '100%' }]} />
              
              {/* Data points and lines */}
              {monthlyTrend.map((item, index) => {
                const xPos = (index / (monthlyTrend.length - 1)) * 100;
                const salesY = 100 - (item.sales / maxMonthlySales) * 100;
                const visitsY = 100 - (item.visits / maxMonthlyVisits) * 100;
                const prayersY = 100 - (item.prayers / maxMonthlyPrayers) * 100;
                
                return (
                  <View key={index} style={[styles.dataPoint, { left: `${xPos}%` }]}>
                    <View style={[styles.point, styles.salesPoint, { top: `${salesY}%` }]}>
                      <View style={styles.tooltip}>
                        <Text style={styles.tooltipText}>TSh {Math.round(item.sales / 1000)}K</Text>
                      </View>
                    </View>
                    <View style={[styles.point, styles.visitsPoint, { top: `${visitsY}%` }]}>
                      <View style={styles.tooltip}>
                        <Text style={styles.tooltipText}>{item.visits} ziara</Text>
                      </View>
                    </View>
                    <View style={[styles.point, styles.prayersPoint, { top: `${prayersY}%` }]}>
                      <View style={styles.tooltip}>
                        <Text style={styles.tooltipText}>{item.prayers} maombi</Text>
                      </View>
                    </View>
                    
                    <Text style={styles.xAxisLabel}>{item.month}</Text>
                  </View>
                );
              })}
              
              {/* Connecting lines */}
              {monthlyTrend.map((item, index) => {
                if (index === monthlyTrend.length - 1) return null;
                
                const x1 = (index / (monthlyTrend.length - 1)) * 100;
                const x2 = ((index + 1) / (monthlyTrend.length - 1)) * 100;
                const y1 = 100 - (item.sales / maxMonthlySales) * 100;
                const y2 = 100 - (monthlyTrend[index + 1].sales / maxMonthlySales) * 100;
                
                return (
                  <View
                    key={`line-${index}`}
                    style={[
                      styles.connectingLine,
                      styles.salesLine,
                      {
                        left: `${x1}%`,
                        top: `${y1}%`,
                        width: `${x2 - x1}%`,
                        height: Math.abs(y2 - y1),
                        transform: [
                          { rotate: `${Math.atan2(y2 - y1, (x2 - x1) * 3)}rad` }
                        ]
                      }
                    ]}
                  />
                );
              })}
            </View>
          </View>
          
          <View style={styles.legendContainer}>
            <View style={styles.legendItem}>
              <View style={[styles.legendColor, { backgroundColor: '#4CAF50' }]} />
              <Text style={styles.legendText}>Mauzo</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendColor, { backgroundColor: '#2196F3' }]} />
              <Text style={styles.legendText}>Ziara</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendColor, { backgroundColor: '#9C27B0' }]} />
              <Text style={styles.legendText}>Maombi</Text>
            </View>
          </View>
        </View>

        {/* Bar Graph - Top Groups by Sales */}
        {topGroups.length > 0 && (
          <View style={styles.chartCard}>
            <Text style={styles.chartTitle}>Vikundi Vinavyoongoza kwa Mauzo</Text>
            <View style={styles.barGraphContainer}>
              {topGroups.map((item, index) => {
                const barHeight = (item.amount / maxGroupAmount) * 150;
                
                return (
                  <View key={index} style={styles.barWrapper}>
                    <View style={[styles.bar, { height: barHeight }]}>
                      <LinearGradient
                        colors={['#4CAF50', '#2E7D32']}
                        style={styles.barGradient}
                        start={{ x: 0, y: 1 }}
                        end={{ x: 0, y: 0 }}
                      />
                    </View>
                    <Text style={styles.barLabel} numberOfLines={1}>
                      {item.group.length > 8 ? item.group.substring(0, 6) + '...' : item.group}
                    </Text>
                    <Text style={styles.barValue}>TSh {Math.round(item.amount / 1000)}K</Text>
                  </View>
                );
              })}
            </View>
          </View>
        )}

        {/* Bar Graph - Top Areas by Visits */}
        {topAreas.length > 0 && (
          <View style={styles.chartCard}>
            <Text style={styles.chartTitle}>Maeneo Yenye Ziara Nyingi</Text>
            <View style={styles.barGraphContainer}>
              {topAreas.map((item, index) => {
                const barHeight = (item.count / maxAreaVisits) * 150;
                
                return (
                  <View key={index} style={styles.barWrapper}>
                    <View style={[styles.bar, { height: barHeight }]}>
                      <LinearGradient
                        colors={['#2196F3', '#1565C0']}
                        style={styles.barGradient}
                        start={{ x: 0, y: 1 }}
                        end={{ x: 0, y: 0 }}
                      />
                    </View>
                    <Text style={styles.barLabel} numberOfLines={1}>
                      {item.area.length > 8 ? item.area.substring(0, 6) + '...' : item.area}
                    </Text>
                    <Text style={styles.barValue}>{item.count}</Text>
                  </View>
                );
              })}
            </View>
          </View>
        )}

        {/* Pie Charts Row */}
        <View style={styles.pieRow}>
          {/* Prayers Pie Chart */}
          {renderPieChart(prayerPieData, 'Hali ya Maombi')}

          {/* Follow-ups Pie Chart */}
          {renderPieChart(followUpPieData, 'Hali ya Wafuatiliaji')}
        </View>

        {/* Books Pie Chart */}
        {renderPieChart(bookPieData, 'Hali ya Vitabu Bure')}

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
  backButton: {
    padding: 5,
  },
  headerTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  filterButton: {
    padding: 5,
  },
  timeRangeIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  timeRangeText: {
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
  kpiRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  kpiCard: {
    width: '48%',
    padding: 20,
    borderRadius: 12,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  kpiValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 5,
  },
  kpiLabel: {
    fontSize: 12,
    color: '#fff',
    opacity: 0.9,
  },
  chartCard: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 20,
    marginBottom: 15,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  chartTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: colors.text,
    marginBottom: 20,
  },
  // Line Graph Styles
  lineGraphContainer: {
    flexDirection: 'row',
    height: 200,
    marginBottom: 20,
  },
  yAxis: {
    width: 40,
    justifyContent: 'space-between',
    paddingVertical: 10,
  },
  axisLabel: {
    fontSize: 10,
    color: colors.textLight,
    textAlign: 'right',
  },
  graphArea: {
    flex: 1,
    position: 'relative',
  },
  gridLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: colors.border,
    opacity: 0.3,
  },
  dataPoint: {
    position: 'absolute',
    width: 30,
    height: '100%',
    marginLeft: -15,
  },
  point: {
    position: 'absolute',
    width: 10,
    height: 10,
    borderRadius: 5,
    marginLeft: -5,
    marginTop: -5,
  },
  salesPoint: {
    backgroundColor: '#4CAF50',
    zIndex: 3,
  },
  visitsPoint: {
    backgroundColor: '#2196F3',
    zIndex: 2,
  },
  prayersPoint: {
    backgroundColor: '#9C27B0',
    zIndex: 1,
  },
  tooltip: {
    position: 'absolute',
    top: -25,
    left: -15,
    backgroundColor: 'rgba(0,0,0,0.8)',
    padding: 4,
    borderRadius: 4,
    minWidth: 60,
    opacity: 0,
  },
  tooltipText: {
    color: '#fff',
    fontSize: 9,
    textAlign: 'center',
  },
  xAxisLabel: {
    position: 'absolute',
    bottom: -20,
    left: -8,
    fontSize: 10,
    color: colors.textLight,
    width: 30,
    textAlign: 'center',
  },
  connectingLine: {
    position: 'absolute',
    height: 2,
    backgroundColor: '#4CAF50',
    opacity: 0.3,
    transformOrigin: 'left',
  },
  salesLine: {
    backgroundColor: '#4CAF50',
  },
  // Bar Graph Styles
  barGraphContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'flex-end',
    height: 200,
  },
  barWrapper: {
    alignItems: 'center',
    width: 50,
  },
  bar: {
    width: 30,
    borderRadius: 6,
    overflow: 'hidden',
  },
  barGradient: {
    width: '100%',
    height: '100%',
  },
  barLabel: {
    fontSize: 11,
    color: colors.textLight,
    marginTop: 5,
    textAlign: 'center',
  },
  barValue: {
    fontSize: 10,
    color: colors.primary,
    marginTop: 2,
    fontWeight: '500',
  },
  // Legend Styles
  legendContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 10,
    flexWrap: 'wrap',
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 10,
    marginBottom: 5,
  },
  legendColor: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 5,
  },
  legendText: {
    fontSize: 11,
    color: colors.text,
  },
  // Pie Chart Styles
  pieRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 15,
  },
  pieChartContainer: {
    width: 150,
    height: 150,
    borderRadius: 75,
    overflow: 'hidden',
    position: 'relative',
    marginBottom: 15,
    alignSelf: 'center',
    backgroundColor: colors.border,
  },
  pieSegment: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  pieSegmentText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
    textShadowColor: 'rgba(0,0,0,0.3)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  pieLegend: {
    marginTop: 10,
  },
  pieLegendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 5,
  },
  pieLegendColor: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 8,
  },
  pieLegendText: {
    fontSize: 12,
    color: colors.text,
    flex: 1,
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
  rangeOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    marginBottom: 10,
    backgroundColor: colors.background,
  },
  rangeOptionSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  rangeOptionText: {
    fontSize: 16,
    color: colors.text,
    marginLeft: 15,
    flex: 1,
  },
  rangeOptionTextSelected: {
    color: '#fff',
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
});