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
  Modal,
  Share,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { File, Directory, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as Print from 'expo-print';
import { getPrayers, savePrayer, updatePrayer, deletePrayer } from '../../../utils/storage';
import colors from '../../../constants/colors';
import { useNavigation } from '@react-navigation/native';

// Types
interface Prayer {
  id: string;
  name: string;
  request: string;
  date: string;
  status?: string;
}

// Simple UUID generator function (replaces react-native-uuid)
const generateUUID = (): string => {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
};

export default function PrayersScreen() {
  const navigation = useNavigation();
  
  // State variables
  const [prayers, setPrayers] = useState<Prayer[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingPrayer, setEditingPrayer] = useState<Prayer | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showExportModal, setShowExportModal] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  
  // Form fields
  const [name, setName] = useState('');
  const [request, setRequest] = useState('');
  const [status, setStatus] = useState('Hajajibiwa');
  
  const scrollViewRef = useRef<ScrollView>(null);

  // Load data on component mount
  useEffect(() => {
    loadPrayers();
  }, []);

  // Load prayers from storage
  const loadPrayers = async () => {
    try {
      const data = await getPrayers();
      setPrayers(data);
    } catch (error) {
      console.error('Error loading prayers:', error);
      Alert.alert('Hitilafu', 'Imeshindwa kupakia maombi');
    }
  };

  // Handle pull-to-refresh
  const onRefresh = async () => {
    setRefreshing(true);
    await loadPrayers();
    setRefreshing(false);
  };

  // Reset form fields
  const resetForm = () => {
    setName('');
    setRequest('');
    setStatus('Hajajibiwa');
    setEditingPrayer(null);
    setShowForm(false);
    Keyboard.dismiss();
  };

  // Handle editing a prayer
  const handleEditPrayer = (prayer: Prayer) => {
    setEditingPrayer(prayer);
    setName(prayer.name);
    setRequest(prayer.request);
    setStatus(prayer.status || 'Hajajibiwa');
    setShowForm(true);
    scrollViewRef.current?.scrollTo({ y: 0, animated: true });
  };

  // Handle deleting a prayer
  const handleDeletePrayer = (prayer: Prayer) => {
    Alert.alert(
      'Futa Ombi',
      'Una uhakika unataka kufuta ombi hili?',
      [
        { text: 'Ghairi', style: 'cancel' },
        {
          text: 'Futa',
          style: 'destructive',
          onPress: async () => {
            try {
              const deleted = await deletePrayer(prayer.id);
              if (deleted) {
                Alert.alert('Naibu', 'Ombi limefutwa');
                await loadPrayers();
              } else {
                Alert.alert('Hitilafu', 'Imeshindwa kufuta ombi');
              }
            } catch (error) {
              console.error('Error deleting prayer:', error);
              Alert.alert('Hitilafu', 'Imeshindwa kufuta ombi');
            }
          },
        },
      ]
    );
  };

  // Handle copying a prayer
  const handleCopyPrayer = (prayer: Prayer) => {
    setName(prayer.name);
    setRequest(prayer.request);
    setStatus(prayer.status || 'Hajajibiwa');
    setEditingPrayer(null);
    setShowForm(true);
    scrollViewRef.current?.scrollTo({ y: 0, animated: true });
  };

  // Handle saving prayer (create or update)
  const handleSavePrayer = async () => {
    if (!name || !request) {
      Alert.alert('Hitilafu', 'Tafadhali jaza jina na ombi');
      return;
    }

    const newPrayer: Prayer = {
      id: editingPrayer ? editingPrayer.id : generateUUID(), // Using custom UUID generator
      name: name,
      request: request,
      date: editingPrayer ? editingPrayer.date : new Date().toISOString().split('T')[0],
      status: status,
    };

    try {
      let saved: boolean;
      if (editingPrayer) {
        saved = await updatePrayer(newPrayer);
      } else {
        saved = await savePrayer(newPrayer);
      }
      
      if (saved) {
        Alert.alert('Naibu', editingPrayer ? 'Ombi limebadilishwa' : 'Ombi limehifadhiwa');
        resetForm();
        await loadPrayers();
      } else {
        Alert.alert('Hitilafu', 'Imeshindwa kuhifadhi ombi');
      }
    } catch (error) {
      console.error('Error saving prayer:', error);
      Alert.alert('Hitilafu', 'Imeshindwa kuhifadhi ombi');
    }
  };

  // Handle status update
  const handleStatusChange = (prayer: Prayer, newStatus: string) => {
    Alert.alert(
      'Badilisha Hali',
      `Una uhakika unataka kubadilisha hali ya ombi kuwa "${newStatus}"?`,
      [
        { text: 'Ghairi', style: 'cancel' },
        {
          text: 'Badilisha',
          onPress: async () => {
            try {
              const updatedPrayer = { ...prayer, status: newStatus };
              const saved = await updatePrayer(updatedPrayer);
              if (saved) {
                await loadPrayers();
              }
            } catch (error) {
              console.error('Error updating status:', error);
            }
          },
        },
      ]
    );
  };

  // Generate HTML content for PDF
  const generateHTMLContent = (): string => {
    const date = new Date().toLocaleDateString('sw-TZ', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });

    const prayerRows = filteredPrayers.map(prayer => `
      <tr>
        <td>${prayer.name}</td>
        <td>${prayer.request}</td>
        <td>${prayer.date}</td>
        <td class="${prayer.status === 'Amejibiwa' ? 'status-answered' : 'status-pending'}">${prayer.status || 'Hajajibiwa'}</td>
      </tr>
    `).join('');

    return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <style>
            body {
              font-family: 'Helvetica', 'Arial', sans-serif;
              padding: 30px;
              background-color: #f5f5f5;
            }
            .container {
              max-width: 1200px;
              margin: 0 auto;
              background-color: white;
              padding: 30px;
              border-radius: 10px;
              box-shadow: 0 2px 10px rgba(0,0,0,0.1);
            }
            h1 {
              color: #7B1FA2;
              text-align: center;
              margin-bottom: 10px;
              font-size: 28px;
            }
            h2 {
              color: #6A1B9A;
              border-bottom: 2px solid #7B1FA2;
              padding-bottom: 8px;
              margin-top: 25px;
            }
            .header {
              text-align: center;
              margin-bottom: 30px;
              background-color: #F3E5F5;
              padding: 20px;
              border-radius: 8px;
            }
            .summary-grid {
              display: grid;
              grid-template-columns: repeat(3, 1fr);
              gap: 15px;
              margin: 20px 0;
            }
            .summary-card {
              background-color: #F3E5F5;
              padding: 15px;
              border-radius: 8px;
              text-align: center;
            }
            .summary-card h3 {
              margin: 0;
              color: #7B1FA2;
              font-size: 14px;
            }
            .summary-card .number {
              font-size: 32px;
              font-weight: bold;
              color: #4A148C;
              margin-top: 5px;
            }
            table {
              width: 100%;
              border-collapse: collapse;
              margin: 15px 0;
            }
            th {
              background-color: #7B1FA2;
              color: white;
              padding: 12px;
              text-align: left;
            }
            td {
              border: 1px solid #E1BEE7;
              padding: 10px;
            }
            tr:nth-child(even) {
              background-color: #F3E5F5;
            }
            .footer {
              text-align: center;
              margin-top: 30px;
              padding-top: 20px;
              border-top: 1px solid #E1BEE7;
              color: #666;
              font-size: 12px;
            }
            .status-pending {
              color: #F57C00;
              font-weight: bold;
            }
            .status-answered {
              color: #388E3C;
              font-weight: bold;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>🙏 RIPOTI YA MAOMBI</h1>
              <p>Imetolewa: ${date}</p>
            </div>

            <div class="summary-grid">
              <div class="summary-card">
                <h3>Jumla ya Maombi</h3>
                <div class="number">${filteredPrayers.length}</div>
              </div>
              <div class="summary-card">
                <h3>Yaliyojibiwa</h3>
                <div class="number">${filteredPrayers.filter(p => p.status === 'Amejibiwa').length}</div>
              </div>
              <div class="summary-card">
                <h3>Yanasubiri</h3>
                <div class="number">${filteredPrayers.filter(p => p.status !== 'Amejibiwa').length}</div>
              </div>
            </div>

            <h2>📋 ORODHA YA MAOMBI</h2>
            <table>
              <thead>
                <tr>
                  <th>Jina</th>
                  <th>Ombi</th>
                  <th>Tarehe</th>
                  <th>Hali</th>
                </tr>
              </thead>
              <tbody>
                ${prayerRows}
              </tbody>
            </table>

            <div class="footer">
              <p>© ${new Date().getFullYear()} HIYO APP - Ripoti ya Maombi</p>
              <p>Hii ni ripoti rasmi kutoka kwenye mfumo wa HIYO</p>
            </div>
          </div>
        </body>
      </html>
    `;
  };

  // Export to PDF file saved in device storage
  const exportToPDF = async () => {
    try {
      Alert.alert('Tafadhali subiri', 'Inaandaa ripoti ya PDF...');
      
      const htmlContent = generateHTMLContent();
      
      const { uri } = await Print.printToFileAsync({
        html: htmlContent,
        base64: false
      });
      
      const pdfDirectory = new Directory(Paths.document, 'HiyoReports');
      
      const dirInfo = await pdfDirectory.exists;
      if (!dirInfo) {
        await pdfDirectory.create();
      }
      
      const fileName = `Maombi_${new Date().toISOString().split('T')[0]}_${Date.now()}.pdf`;
      const destinationFile = new File(pdfDirectory, fileName);
      
      const tempFile = new File(uri);
      await tempFile.copy(destinationFile);
      await tempFile.delete();
      
      Alert.alert(
        'Naibu',
        `Ripoti ya PDF imehifadhiwa kwa success`,
        [
          {
            text: 'Fungua',
            onPress: async () => {
              if (await Sharing.isAvailableAsync()) {
                await Sharing.shareAsync(destinationFile.uri, {
                  mimeType: 'application/pdf',
                  dialogTitle: 'Fungua PDF',
                  UTI: 'com.adobe.pdf'
                });
              }
            }
          },
          { text: 'Sawa', style: 'cancel' }
        ]
      );
    } catch (error) {
      console.error('Error exporting to PDF:', error);
      Alert.alert('Hitilafu', 'Imeshindwa kuunda ripoti ya PDF: ' + (error as Error).message);
    }
  };

  // Share report as text
  const shareReport = async () => {
    try {
      const summary = `RIPOTI YA MAOMBI\n\n` +
        `Tarehe: ${new Date().toLocaleDateString('sw-TZ')}\n` +
        `Jumla ya Maombi: ${filteredPrayers.length}\n` +
        `Yaliyojibiwa: ${filteredPrayers.filter(p => p.status === 'Amejibiwa').length}\n` +
        `Yanasubiri: ${filteredPrayers.filter(p => p.status !== 'Amejibiwa').length}\n\n` +
        `ORODHA YA MAOMBI:\n` +
        filteredPrayers.map(p => 
          `- ${p.name}: ${p.request} (${p.date}) - ${p.status || 'Hajajibiwa'}`
        ).join('\n');
      
      await Share.share({
        message: summary,
        title: 'Ripoti ya Maombi',
      });
    } catch (error) {
      console.error('Error sharing:', error);
      Alert.alert('Hitilafu', 'Imeshindwa kushiriki ripoti');
    }
  };

  // Filter prayers based on search query
  const filteredPrayers = prayers.filter(prayer =>
    prayer.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    prayer.request.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Render export modal
  const renderExportModal = () => (
    <Modal
      visible={showExportModal}
      transparent
      animationType="slide"
      onRequestClose={() => setShowExportModal(false)}
    >
      <TouchableWithoutFeedback onPress={() => setShowExportModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Hamisha Maombi</Text>
            
            <TouchableOpacity
              style={styles.exportOption}
              onPress={() => {
                setShowExportModal(false);
                setTimeout(() => exportToPDF(), 300);
              }}
            >
              <Ionicons name="document-text-outline" size={24} color={colors.primary} />
              <Text style={styles.exportOptionText}>Hamisha kwenye PDF</Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={styles.exportOption}
              onPress={() => {
                setShowExportModal(false);
                setTimeout(() => shareReport(), 300);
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
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>MAOMBI</Text>
        <View style={styles.headerButtons}>
          <TouchableOpacity
            style={styles.headerButton}
            onPress={() => setShowExportModal(true)}
          >
            <Ionicons name="download-outline" size={24} color="#fff" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Main Content */}
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.keyboardAvoidingView}
      >
        <ScrollView
          ref={scrollViewRef}
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={true}
          keyboardShouldPersistTaps="handled"
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={[colors.primary]}
              tintColor={colors.primary}
            />
          }
        >
          {/* Search Bar */}
          <View style={styles.searchContainer}>
            <Ionicons name="search-outline" size={20} color={colors.textLight} />
            <TextInput
              style={styles.searchInput}
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Tafuta maombi..."
              placeholderTextColor={colors.textLight}
            />
            {searchQuery !== '' && (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <Ionicons name="close-circle-outline" size={20} color={colors.textLight} />
              </TouchableOpacity>
            )}
          </View>

          {/* Summary Card */}
          <View style={styles.summaryCard}>
            <Text style={styles.summaryNumber}>{filteredPrayers.length}</Text>
            <Text style={styles.summaryLabel}>Jumla ya Maombi</Text>
            <View style={styles.summaryStats}>
              <View style={styles.summaryStat}>
                <Text style={styles.summaryStatValue}>
                  {filteredPrayers.filter(p => p.status === 'Amejibiwa').length}
                </Text>
                <Text style={styles.summaryStatLabel}>Yamejibiwa</Text>
              </View>
              <View style={styles.summaryDivider} />
              <View style={styles.summaryStat}>
                <Text style={styles.summaryStatValue}>
                  {filteredPrayers.filter(p => p.status !== 'Amejibiwa').length}
                </Text>
                <Text style={styles.summaryStatLabel}>Yanasubiri</Text>
              </View>
            </View>
          </View>

          {/* Add Prayer Button */}
          {!showForm ? (
            <TouchableOpacity 
              style={styles.addButton}
              onPress={() => setShowForm(true)}
              activeOpacity={0.8}
            >
              <Ionicons name="add-circle-outline" size={24} color="#fff" />
              <Text style={styles.addButtonText}>ONGEZA OMBI</Text>
            </TouchableOpacity>
          ) : (
            <View style={styles.formContainer}>
              <Text style={styles.formTitle}>
                {editingPrayer ? 'HARIRI OMBI' : 'OMBI JIPYA'}
              </Text>

              <View style={styles.inputContainer}>
                <Text style={styles.label}>Jina *</Text>
                <TextInput
                  style={styles.input}
                  value={name}
                  onChangeText={setName}
                  placeholder="Weka jina la mwombaji"
                  placeholderTextColor={colors.textLight}
                />
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.label}>Ombi *</Text>
                <TextInput
                  style={[styles.input, styles.textArea]}
                  value={request}
                  onChangeText={setRequest}
                  placeholder="Weka ombi (mf: Uponyaji, Kazi, Ndoa...)"
                  placeholderTextColor={colors.textLight}
                  multiline
                  numberOfLines={3}
                  textAlignVertical="top"
                />
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.label}>Hali ya Ombi</Text>
                <View style={styles.statusContainer}>
                  <TouchableOpacity
                    style={[
                      styles.statusOption,
                      status === 'Hajajibiwa' && styles.statusOptionActive
                    ]}
                    onPress={() => setStatus('Hajajibiwa')}
                  >
                    <Text style={[
                      styles.statusOptionText,
                      status === 'Hajajibiwa' && styles.statusOptionTextActive
                    ]}>Hajajibiwa</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[
                      styles.statusOption,
                      status === 'Amejibiwa' && styles.statusOptionActive
                    ]}
                    onPress={() => setStatus('Amejibiwa')}
                  >
                    <Text style={[
                      styles.statusOptionText,
                      status === 'Amejibiwa' && styles.statusOptionTextActive
                    ]}>Amejibiwa</Text>
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.formButtons}>
                <TouchableOpacity 
                  style={[styles.formButton, styles.cancelButton]}
                  onPress={resetForm}
                >
                  <Text style={styles.cancelButtonText}>Ghairi</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={[styles.formButton, styles.saveButton]}
                  onPress={handleSavePrayer}
                >
                  <Text style={styles.saveButtonText}>
                    {editingPrayer ? 'Badilisha' : 'Hifadhi'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {/* Prayers List */}
          <View style={styles.listContainer}>
            <Text style={styles.listTitle}>Maombi Yaliyohifadhiwa</Text>
            
            {filteredPrayers.length === 0 ? (
              <Text style={styles.emptyText}>Hakuna maombi bado</Text>
            ) : (
              filteredPrayers.map((prayer) => (
                <View key={prayer.id} style={styles.prayerCard}>
                  <View style={styles.prayerHeader}>
                    <View style={styles.prayerTitleContainer}>
                      <Text style={styles.prayerName}>{prayer.name}</Text>
                      <TouchableOpacity
                        onPress={() => handleStatusChange(
                          prayer, 
                          prayer.status === 'Amejibiwa' ? 'Hajajibiwa' : 'Amejibiwa'
                        )}
                      >
                        <View style={[
                          styles.statusBadge, 
                          prayer.status === 'Amejibiwa' ? styles.statusAnswered : styles.statusPending
                        ]}>
                          <Text style={styles.statusText}>
                            {prayer.status || 'Hajajibiwa'}
                          </Text>
                        </View>
                      </TouchableOpacity>
                    </View>
                    <Text style={styles.prayerDate}>{prayer.date}</Text>
                  </View>
                  
                  <Text style={styles.prayerRequest}>{prayer.request}</Text>

                  {/* Action Buttons */}
                  <View style={styles.prayerActions}>
                    <TouchableOpacity
                      style={[styles.actionButton, styles.copyButton]}
                      onPress={() => handleCopyPrayer(prayer)}
                    >
                      <Ionicons name="copy-outline" size={16} color="#fff" />
                      <Text style={styles.actionButtonText}>Nakili</Text>
                    </TouchableOpacity>
                    
                    <TouchableOpacity
                      style={[styles.actionButton, styles.editButton]}
                      onPress={() => handleEditPrayer(prayer)}
                    >
                      <Ionicons name="pencil-outline" size={16} color="#fff" />
                      <Text style={styles.actionButtonText}>Hariri</Text>
                    </TouchableOpacity>
                    
                    <TouchableOpacity
                      style={[styles.actionButton, styles.deleteButton]}
                      onPress={() => handleDeletePrayer(prayer)}
                    >
                      <Ionicons name="trash-outline" size={16} color="#fff" />
                      <Text style={styles.actionButtonText}>Futa</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))
            )}
          </View>

          {/* Bottom padding */}
          <View style={styles.bottomPadding} />
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Export Modal */}
      {renderExportModal()}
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
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    zIndex: 10,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  backButton: {
    padding: 5,
    position: 'absolute',
    left: 15,
    zIndex: 10,
  },
  headerTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
    flex: 1,
    textAlign: 'center',
  },
  headerButtons: {
    position: 'absolute',
    right: 15,
    flexDirection: 'row',
  },
  headerButton: {
    padding: 5,
  },
  keyboardAvoidingView: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 10,
    paddingTop: 10,
    paddingBottom: 30,
  },
  searchContainer: {
    backgroundColor: colors.surface,
    padding: 12,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  searchInput: {
    flex: 1,
    marginLeft: 10,
    fontSize: 16,
    color: colors.text,
    padding: 0,
  },
  summaryCard: {
    backgroundColor: colors.surface,
    marginBottom: 10,
    padding: 20,
    borderRadius: 10,
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  summaryNumber: {
    fontSize: 36,
    fontWeight: 'bold',
    color: colors.primary,
  },
  summaryLabel: {
    fontSize: 14,
    color: colors.textLight,
    marginTop: 5,
  },
  summaryStats: {
    flexDirection: 'row',
    marginTop: 15,
    paddingTop: 15,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  summaryStat: {
    flex: 1,
    alignItems: 'center',
  },
  summaryDivider: {
    width: 1,
    height: 30,
    backgroundColor: colors.border,
  },
  summaryStatValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.primary,
  },
  summaryStatLabel: {
    fontSize: 11,
    color: colors.textLight,
    marginTop: 2,
  },
  addButton: {
    backgroundColor: colors.primary,
    marginBottom: 10,
    padding: 15,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  addButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 10,
  },
  formContainer: {
    backgroundColor: colors.surface,
    marginBottom: 10,
    padding: 15,
    borderRadius: 10,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  formTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.primary,
    marginBottom: 15,
    textAlign: 'center',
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
  statusContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: colors.background,
    borderRadius: 8,
    padding: 5,
  },
  statusOption: {
    flex: 1,
    padding: 10,
    borderRadius: 6,
    alignItems: 'center',
    marginHorizontal: 5,
    borderWidth: 1,
    borderColor: colors.border,
  },
  statusOptionActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  statusOptionText: {
    color: colors.text,
    fontSize: 14,
  },
  statusOptionTextActive: {
    color: '#fff',
    fontWeight: 'bold',
  },
  formButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  formButton: {
    flex: 1,
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginHorizontal: 5,
  },
  cancelButton: {
    backgroundColor: colors.error,
  },
  cancelButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
  saveButton: {
    backgroundColor: colors.primary,
  },
  saveButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
  listContainer: {
    backgroundColor: colors.surface,
    padding: 15,
    borderRadius: 10,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  listTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: colors.text,
    marginBottom: 15,
  },
  prayerCard: {
    backgroundColor: colors.background,
    padding: 15,
    borderRadius: 8,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  prayerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  prayerTitleContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  prayerName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: colors.text,
    marginRight: 8,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusPending: {
    backgroundColor: colors.warning,
  },
  statusAnswered: {
    backgroundColor: colors.success,
  },
  statusText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: 'bold',
  },
  prayerDate: {
    fontSize: 11,
    color: colors.textLight,
  },
  prayerRequest: {
    fontSize: 14,
    color: colors.text,
    marginBottom: 15,
    lineHeight: 20,
  },
  prayerActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 10,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 5,
    marginLeft: 10,
  },
  copyButton: {
    backgroundColor: colors.info,
  },
  editButton: {
    backgroundColor: colors.warning,
  },
  deleteButton: {
    backgroundColor: colors.error,
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
    marginLeft: 5,
  },
  emptyText: {
    textAlign: 'center',
    color: colors.textLight,
    padding: 20,
    fontSize: 16,
  },
  bottomPadding: {
    height: 20,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: colors.surface,
    borderRadius: 10,
    padding: 20,
    width: '80%',
    maxWidth: 400,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.primary,
    marginBottom: 15,
    textAlign: 'center',
  },
  modalButton: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginHorizontal: 5,
  },
  modalCancelButton: {
    backgroundColor: colors.error,
  },
  modalCancelText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 14,
  },
  exportOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    marginBottom: 10,
    backgroundColor: colors.background,
  },
  exportOptionText: {
    fontSize: 16,
    color: colors.text,
    marginLeft: 15,
    flex: 1,
  },
});