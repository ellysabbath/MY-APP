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
import { Picker } from '@react-native-picker/picker';
import { File, Directory, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as Print from 'expo-print';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getSales, saveSale, getWorks, updateSale, deleteSale } from '../../../utils/storage';
import colors from '../../../constants/colors';
import { useNavigation } from '@react-navigation/native';

// Types
interface Sale {
  id: string;
  groupName: string;
  quantity: number;
  pricePerBook: number;
  total: number;
  date: string;
  workId: string | null;
}

interface Work {
  id: string;
  title: string;
  date: string;
}

const CUSTOM_GROUPS_KEY = '@custom_groups';

// Simple UUID generator function
const generateUUID = (): string => {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
};

export default function SalesScreen() {
  const navigation = useNavigation();
  
  // State variables
  const [sales, setSales] = useState<Sale[]>([]);
  const [works, setWorks] = useState<Work[]>([]);
  const [selectedWork, setSelectedWork] = useState<string>('');
  const [groupName, setGroupName] = useState<string>('');
  const [quantity, setQuantity] = useState<string>('');
  const [pricePerBook, setPricePerBook] = useState<string>('');
  const [showForm, setShowForm] = useState<boolean>(false);
  const [editingSale, setEditingSale] = useState<Sale | null>(null);
  const [showGroupModal, setShowGroupModal] = useState<boolean>(false);
  const [customGroup, setCustomGroup] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [showExportModal, setShowExportModal] = useState<boolean>(false);
  const [customGroups, setCustomGroups] = useState<string[]>([]);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  
  const scrollViewRef = useRef<ScrollView>(null);

  // Predefined book groups
  const defaultBookGroups: string[] = [
    'Kesha la Asubuhi',
    'Kesha la Mchana',
    'Kesha la Jioni',
    'Kesha la Usiku',
    'Jumapili Asubuhi',
    'Jumapili Jioni',
    'Kesha la Wiki',
  ];

  // Combine default and custom groups
  const bookGroups = [...defaultBookGroups, ...customGroups];

  // Load data on component mount
  useEffect(() => {
    loadData();
    loadCustomGroups();
  }, []);

  // Load custom groups from AsyncStorage
  const loadCustomGroups = async () => {
    try {
      const savedGroups = await AsyncStorage.getItem(CUSTOM_GROUPS_KEY);
      if (savedGroups) {
        setCustomGroups(JSON.parse(savedGroups));
      }
    } catch (error) {
      console.error('Error loading custom groups:', error);
    }
  };

  // Save custom group to AsyncStorage
  const saveCustomGroup = async (group: string) => {
    try {
      const updatedGroups = [...customGroups, group];
      await AsyncStorage.setItem(CUSTOM_GROUPS_KEY, JSON.stringify(updatedGroups));
      setCustomGroups(updatedGroups);
    } catch (error) {
      console.error('Error saving custom group:', error);
      throw error;
    }
  };

  // Load sales and works data
  const loadData = async (): Promise<void> => {
    try {
      const [salesData, worksData] = await Promise.all([
        getSales(),
        getWorks()
      ]);
      setSales(salesData);
      setWorks(worksData);
    } catch (error) {
      console.error('Error loading data:', error);
      Alert.alert('Hitilafu', 'Imeshindwa kupakia data');
    }
  };

  // Handle refresh
  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    await loadCustomGroups();
    setRefreshing(false);
  };

  // Calculate total price
  const calculateTotal = (): number => {
    const qty = parseInt(quantity) || 0;
    const price = parseInt(pricePerBook) || 0;
    return qty * price;
  };

  // Handle adding custom group
  const handleAddCustomGroup = async () => {
    if (!customGroup.trim()) {
      Alert.alert('Hitilafu', 'Tafadhali ingiza jina la kikundi');
      return;
    }

    const newGroup = customGroup.trim();
    if (bookGroups.includes(newGroup)) {
      Alert.alert('Hitilafu', 'Kikundi hiki tayari kipo');
      return;
    }

    try {
      await saveCustomGroup(newGroup);
      setGroupName(newGroup);
      setCustomGroup('');
      setShowGroupModal(false);
      Alert.alert('Naibu', 'Kikundi kimeongezwa');
    } catch (error) {
      Alert.alert('Hitilafu', 'Imeshindwa kuongeza kikundi');
    }
  };

  // Handle saving sale (create or update)
  const handleSaveSale = async (): Promise<void> => {
    if (!groupName) {
      Alert.alert('Hitilafu', 'Tafadhali chagua kikundi cha kitabu');
      return;
    }

    if (!quantity) {
      Alert.alert('Hitilafu', 'Tafadhali ingiza idadi');
      return;
    }

    if (!pricePerBook) {
      Alert.alert('Hitilafu', 'Tafadhali ingiza bei');
      return;
    }

    const qty = parseInt(quantity);
    const price = parseInt(pricePerBook);

    if (qty <= 0) {
      Alert.alert('Hitilafu', 'Idadi lazima iwe zaidi ya 0');
      return;
    }

    if (price <= 0) {
      Alert.alert('Hitilafu', 'Bei lazima iwe zaidi ya 0');
      return;
    }

    const newSale: Sale = {
      id: editingSale ? editingSale.id : generateUUID(),
      groupName,
      quantity: qty,
      pricePerBook: price,
      total: calculateTotal(),
      date: editingSale ? editingSale.date : new Date().toISOString().split('T')[0],
      workId: selectedWork || null,
    };

    try {
      let saved: boolean;
      if (editingSale) {
        saved = await updateSale(newSale);
      } else {
        saved = await saveSale(newSale);
      }
      
      if (saved) {
        Alert.alert('Naibu', editingSale ? 'Mauzo yamebadilishwa' : 'Mauzo yamehifadhiwa');
        resetForm();
        await loadData();
      } else {
        Alert.alert('Hitilafu', 'Imeshindwa kuhifadhi mauzo');
      }
    } catch (error) {
      console.error('Error saving sale:', error);
      Alert.alert('Hitilafu', 'Imeshindwa kuhifadhi mauzo');
    }
  };

  // Reset form fields
  const resetForm = () => {
    setGroupName('');
    setQuantity('');
    setPricePerBook('');
    setSelectedWork('');
    setEditingSale(null);
    setShowForm(false);
    Keyboard.dismiss();
  };

  // Handle editing a sale
  const handleEditSale = (sale: Sale) => {
    setEditingSale(sale);
    setGroupName(sale.groupName);
    setQuantity(sale.quantity.toString());
    setPricePerBook(sale.pricePerBook.toString());
    setSelectedWork(sale.workId || '');
    setShowForm(true);
    // Scroll to top when editing
    scrollViewRef.current?.scrollTo({ y: 0, animated: true });
  };

  // Handle deleting a sale
  const handleDeleteSale = (sale: Sale) => {
    Alert.alert(
      'Futa Mauzo',
      'Una uhakika unataka kufuta mauzo haya?',
      [
        { 
          text: 'Ghairi', 
          style: 'cancel' 
        },
        {
          text: 'Futa',
          style: 'destructive',
          onPress: async () => {
            try {
              const deleted = await deleteSale(sale.id);
              if (deleted) {
                Alert.alert('Naibu', 'Mauzo yamefutwa');
                await loadData();
              } else {
                Alert.alert('Hitilafu', 'Imeshindwa kufuta mauzo');
              }
            } catch (error) {
              console.error('Error deleting sale:', error);
              Alert.alert('Hitilafu', 'Imeshindwa kufuta mauzo');
            }
          },
        },
      ]
    );
  };

  // Handle copying a sale
  const handleCopySale = (sale: Sale) => {
    setGroupName(sale.groupName);
    setQuantity(sale.quantity.toString());
    setPricePerBook(sale.pricePerBook.toString());
    setSelectedWork(sale.workId || '');
    setEditingSale(null);
    setShowForm(true);
    // Scroll to top when copying
    scrollViewRef.current?.scrollTo({ y: 0, animated: true });
  };

  // Generate HTML content for PDF
  const generateHTMLContent = (): string => {
    const date = new Date().toLocaleDateString('sw-TZ', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
    
    const salesRows = filteredSales.map(sale => `
      <tr>
        <td>${sale.groupName}</td>
        <td>${sale.date}</td>
        <td>${sale.quantity}</td>
        <td>TSh ${sale.pricePerBook.toLocaleString()}</td>
        <td>TSh ${sale.total.toLocaleString()}</td>
      </tr>
    `).join('');

    const workInfo = works.length > 0 ? `
      <h3>Kazi Zilizopo</h3>
      <table>
        <thead>
          <tr>
            <th>Jina la Kazi</th>
            <th>Tarehe</th>
          </tr>
        </thead>
        <tbody>
          ${works.map(work => `
            <tr>
              <td>${work.title}</td>
              <td>${work.date}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    ` : '';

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
              color: #2E7D32;
              text-align: center;
              margin-bottom: 10px;
              font-size: 28px;
            }
            h2 {
              color: #1B5E20;
              border-bottom: 2px solid #2E7D32;
              padding-bottom: 8px;
              margin-top: 25px;
            }
            .header {
              text-align: center;
              margin-bottom: 30px;
              background-color: #E8F5E9;
              padding: 20px;
              border-radius: 8px;
            }
            .summary-card {
              background-color: #E8F5E9;
              padding: 20px;
              border-radius: 8px;
              text-align: center;
              margin: 20px 0;
            }
            .summary-card .amount {
              font-size: 32px;
              font-weight: bold;
              color: #1B5E20;
            }
            table {
              width: 100%;
              border-collapse: collapse;
              margin: 15px 0;
            }
            th {
              background-color: #2E7D32;
              color: white;
              padding: 12px;
              text-align: left;
            }
            td {
              border: 1px solid #C8E6C9;
              padding: 10px;
            }
            tr:nth-child(even) {
              background-color: #F1F8E9;
            }
            .footer {
              text-align: center;
              margin-top: 30px;
              padding-top: 20px;
              border-top: 1px solid #C8E6C9;
              color: #666;
              font-size: 12px;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>📊 RIPOTI YA MAUZO</h1>
              <p>Imetolewa: ${date}</p>
            </div>

            <div class="summary-card">
              <h3>Jumla ya Mauzo Yote</h3>
              <div class="amount">TSh ${totalAllSales.toLocaleString()}</div>
              <p>Idadi ya Miamala: ${filteredSales.length}</p>
            </div>

            <h2>💰 ORODHA YA MAUZO</h2>
            <table>
              <thead>
                <tr>
                  <th>Kikundi</th>
                  <th>Tarehe</th>
                  <th>Idadi</th>
                  <th>Bei (TSh)</th>
                  <th>Jumla (TSh)</th>
                </tr>
              </thead>
              <tbody>
                ${salesRows}
              </tbody>
            </table>

            ${workInfo}

            <div class="footer">
              <p>© ${new Date().getFullYear()} HIYO APP - Ripoti ya Mauzo</p>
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
      // Show loading alert
      Alert.alert('Tafadhali subiri', 'Inaandaa ripoti ya PDF...');
      
      // Generate HTML content
      const htmlContent = generateHTMLContent();
      
      // Create PDF file using expo-print
      const { uri } = await Print.printToFileAsync({
        html: htmlContent,
        base64: false
      });
      
      // Create a directory for PDFs in the document directory
      const pdfDirectory = new Directory(Paths.document, 'HiyoReports');
      await pdfDirectory.create(); // Creates the directory if it doesn't exist
      
      // Generate filename with timestamp
      const fileName = `Mauzo_${new Date().toISOString().split('T')[0]}_${Date.now()}.pdf`;
      
      // Create destination file in our app's document directory
      const destinationFile = new File(pdfDirectory, fileName);
      
      // Copy the temporary PDF to our permanent location
      const tempFile = new File(uri);
      await tempFile.copy(destinationFile);
      
      // Delete the temporary file
      await tempFile.delete();
      
      // Show success message with file location
      Alert.alert(
        'Naibu',
        `Ripoti ya PDF imehifadhiwa kwa success`,
        [
          {
            text: 'Fungua',
            onPress: async () => {
              // Open the PDF file if sharing is available
              if (await Sharing.isAvailableAsync()) {
                await Sharing.shareAsync(destinationFile.uri, {
                  mimeType: 'application/pdf',
                  dialogTitle: 'Fungua PDF',
                  UTI: 'com.adobe.pdf'
                });
              }
            }
          },
          {
            text: 'Sawa',
            style: 'cancel'
          }
        ]
      );
    } catch (error) {
      console.error('Error exporting to PDF:', error);
      Alert.alert('Hitilafu', 'Imeshindwa kuunda ripoti ya PDF: ' + (error as Error).message);
    }
  };

  // Share report directly as text (keeping this option)
  const shareReport = async () => {
    try {
      const content = generateHTMLContent().replace(/<[^>]*>/g, ''); // Strip HTML for text sharing
      await Share.share({
        message: content,
        title: 'Ripoti ya Mauzo',
      });
    } catch (error) {
      console.error('Error sharing:', error);
      Alert.alert('Hitilafu', 'Imeshindwa kushiriki ripoti');
    }
  };

  // Filter sales based on search query
  const filteredSales = sales.filter(sale =>
    sale.groupName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    sale.date.includes(searchQuery)
  );

  // Calculate total of all sales
  const totalAllSales = filteredSales.reduce((sum, sale) => sum + sale.total, 0);

  // Render add group modal
  const renderGroupModal = () => (
    <Modal
      visible={showGroupModal}
      transparent
      animationType="slide"
      onRequestClose={() => setShowGroupModal(false)}
    >
      <TouchableWithoutFeedback onPress={() => setShowGroupModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Ongeza Kikundi Kipya</Text>
            
            <TextInput
              style={styles.modalInput}
              value={customGroup}
              onChangeText={setCustomGroup}
              placeholder="Ingiza jina la kikundi"
              placeholderTextColor={colors.textLight}
              autoFocus
            />
            
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.modalCancelButton]}
                onPress={() => {
                  setCustomGroup('');
                  setShowGroupModal(false);
                }}
              >
                <Text style={styles.modalCancelText}>Ghairi</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={[styles.modalButton, styles.modalSaveButton]}
                onPress={handleAddCustomGroup}
              >
                <Text style={styles.modalSaveText}>Ongeza</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </TouchableWithoutFeedback>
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
      <TouchableWithoutFeedback onPress={() => setShowExportModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Hamisha Mauzo</Text>
            
            <TouchableOpacity
              style={styles.exportOption}
              onPress={() => {
                setShowExportModal(false);
                // Small delay to allow modal to close
                setTimeout(() => {
                  exportToPDF();
                }, 300);
              }}
            >
              <Ionicons name="document-text-outline" size={24} color={colors.primary} />
              <Text style={styles.exportOptionText}>Hamisha kwenye PDF</Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={styles.exportOption}
              onPress={() => {
                setShowExportModal(false);
                // Small delay to allow modal to close
                setTimeout(() => {
                  shareReport();
                }, 300);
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

  // Main render
  return (
    <View style={styles.container}>
      {/* Header - Fixed at top */}
      <View style={styles.header}>
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>MAUZO</Text>
        <View style={styles.headerButtons}>
          <TouchableOpacity
            style={styles.headerButton}
            onPress={() => setShowExportModal(true)}
          >
            <Ionicons name="download-outline" size={24} color="#fff" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Main Scrollable Content */}
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.keyboardAvoidingView}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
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
              placeholder="Tafuta mauzo..."
              placeholderTextColor={colors.textLight}
            />
            {searchQuery !== '' && (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <Ionicons name="close-circle" size={20} color={colors.textLight} />
              </TouchableOpacity>
            )}
          </View>

          {/* Summary Card */}
          <View style={styles.summaryCard}>
            <Text style={styles.summaryTitle}>Jumla ya Mauzo Yote</Text>
            <Text style={styles.summaryAmount}>TSh {totalAllSales.toLocaleString()}</Text>
            <Text style={styles.summarySub}>Idadi ya Miamala: {filteredSales.length}</Text>
          </View>

          {/* Add Sale Button or Form */}
          {!showForm ? (
            <TouchableOpacity 
              style={styles.addButton}
              onPress={() => setShowForm(true)}
              activeOpacity={0.8}
            >
              <Ionicons name="add-circle-outline" size={24} color="#fff" />
              <Text style={styles.addButtonText}>ONGEZA MAUZO</Text>
            </TouchableOpacity>
          ) : (
            <View style={styles.formContainer}>
              <Text style={styles.formTitle}>
                {editingSale ? 'HARIRI MAUZO' : 'MAUZO MAPYA'}
              </Text>

              {/* Work Selection (Optional) */}
              <View style={styles.inputContainer}>
                <Text style={styles.label}>Chagua Kazi (Hiari)</Text>
                <View style={styles.pickerContainer}>
                  <Picker
                    selectedValue={selectedWork}
                    onValueChange={setSelectedWork}
                    style={styles.picker}
                  >
                    <Picker.Item label="-- Chagua Kazi --" value="" />
                    {works.map((work) => (
                      <Picker.Item 
                        key={work.id} 
                        label={`${work.title} (${work.date})`} 
                        value={work.id} 
                      />
                    ))}
                  </Picker>
                </View>
              </View>

              {/* Book Group Selection */}
              <View style={styles.inputContainer}>
                <Text style={styles.label}>Kikundi cha Kitabu *</Text>
                <View style={styles.groupInputContainer}>
                  <View style={[styles.pickerContainer, { flex: 1 }]}>
                    <Picker
                      selectedValue={groupName}
                      onValueChange={setGroupName}
                      style={styles.picker}
                    >
                      <Picker.Item label="-- Chagua Kikundi --" value="" />
                      {bookGroups.map((group, index) => (
                        <Picker.Item key={index} label={group} value={group} />
                      ))}
                    </Picker>
                  </View>
                  <TouchableOpacity
                    style={styles.addGroupButton}
                    onPress={() => setShowGroupModal(true)}
                  >
                    <Ionicons name="add-outline" size={24} color="#fff" />
                  </TouchableOpacity>
                </View>
              </View>

              {/* Quantity and Price */}
              <View style={styles.row}>
                <View style={[styles.inputContainer, { flex: 1, marginRight: 5 }]}>
                  <Text style={styles.label}>Idadi *</Text>
                  <TextInput
                    style={styles.input}
                    value={quantity}
                    onChangeText={setQuantity}
                    keyboardType="numeric"
                    placeholder="0"
                    placeholderTextColor={colors.textLight}
                  />
                </View>
                
                <View style={[styles.inputContainer, { flex: 1, marginLeft: 5 }]}>
                  <Text style={styles.label}>Bei @ *</Text>
                  <TextInput
                    style={styles.input}
                    value={pricePerBook}
                    onChangeText={setPricePerBook}
                    keyboardType="numeric"
                    placeholder="TSh"
                    placeholderTextColor={colors.textLight}
                  />
                </View>
              </View>

              {/* Total Display */}
              <View style={styles.totalContainer}>
                <Text style={styles.totalLabel}>Jumla:</Text>
                <Text style={styles.totalAmount}>
                  TSh {calculateTotal().toLocaleString()}
                </Text>
              </View>

              {/* Form Buttons */}
              <View style={styles.formButtons}>
                <TouchableOpacity 
                  style={[styles.formButton, styles.cancelButton]}
                  onPress={resetForm}
                >
                  <Text style={styles.cancelButtonText}>Ghairi</Text>
                </TouchableOpacity>
                
                <TouchableOpacity 
                  style={[styles.formButton, styles.saveButton]}
                  onPress={handleSaveSale}
                >
                  <Text style={styles.saveButtonText}>
                    {editingSale ? 'Badilisha' : 'Hifadhi'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {/* Sales List */}
          <View style={styles.listContainer}>
            <Text style={styles.listTitle}>Mauzo Yaliyopita</Text>
            
            {filteredSales.length === 0 ? (
              <Text style={styles.emptyText}>Hakuna mauzo bado</Text>
            ) : (
              filteredSales.map((sale) => (
                <View key={sale.id} style={styles.saleCard}>
                  <View style={styles.saleHeader}>
                    <Text style={styles.saleGroup}>{sale.groupName}</Text>
                    <Text style={styles.saleDate}>{sale.date}</Text>
                  </View>
                  
                  <View style={styles.saleDetails}>
                    <Text style={styles.saleText}>Idadi: {sale.quantity}</Text>
                    <Text style={styles.saleText}>
                      Bei: TSh {sale.pricePerBook.toLocaleString()}
                    </Text>
                  </View>
                  
                  <View style={styles.saleFooter}>
                    <Text style={styles.saleTotal}>
                      Jumla: TSh {sale.total.toLocaleString()}
                    </Text>
                  </View>
                  
                  {/* Action Buttons */}
                  <View style={styles.saleActions}>
                    <TouchableOpacity
                      style={[styles.actionButton, styles.copyButton]}
                      onPress={() => handleCopySale(sale)}
                    >
                      <Ionicons name="copy-outline" size={16} color="#fff" />
                      <Text style={styles.actionButtonText}>Nakili</Text>
                    </TouchableOpacity>
                    
                    <TouchableOpacity
                      style={[styles.actionButton, styles.editButton]}
                      onPress={() => handleEditSale(sale)}
                    >
                      <Ionicons name="pencil-outline" size={16} color="#fff" />
                      <Text style={styles.actionButtonText}>Hariri</Text>
                    </TouchableOpacity>
                    
                    <TouchableOpacity
                      style={[styles.actionButton, styles.deleteButton]}
                      onPress={() => handleDeleteSale(sale)}
                    >
                      <Ionicons name="trash-outline" size={16} color="#fff" />
                      <Text style={styles.actionButtonText}>Futa</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))
            )}
          </View>

          {/* Extra bottom padding for better scrolling */}
          <View style={styles.bottomPadding} />
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Modals */}
      {renderGroupModal()}
      {renderExportModal()}
    </View>
  );
}

// Styles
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
    padding: 20,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 10,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  summaryTitle: {
    fontSize: 14,
    color: colors.textLight,
    marginBottom: 5,
  },
  summaryAmount: {
    fontSize: 32,
    fontWeight: 'bold',
    color: colors.primary,
  },
  summarySub: {
    fontSize: 12,
    color: colors.textLight,
    marginTop: 5,
  },
  addButton: {
    backgroundColor: colors.primary,
    padding: 15,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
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
    padding: 15,
    borderRadius: 10,
    marginBottom: 10,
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
  pickerContainer: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    backgroundColor: colors.background,
    overflow: 'hidden',
  },
  picker: {
    height: 50,
    color: colors.text,
  },
  groupInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  addGroupButton: {
    backgroundColor: colors.primary,
    width: 50,
    height: 50,
    borderRadius: 8,
    marginLeft: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  totalContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 15,
    backgroundColor: colors.secondary + '20',
    borderRadius: 8,
    marginBottom: 15,
  },
  totalLabel: {
    fontSize: 16,
    fontWeight: 'bold',
    color: colors.text,
  },
  totalAmount: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.primary,
  },
  formButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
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
    marginBottom: 10,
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
  saleCard: {
    backgroundColor: colors.background,
    padding: 15,
    borderRadius: 8,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  saleHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  saleGroup: {
    fontSize: 16,
    fontWeight: 'bold',
    color: colors.text,
    flex: 1,
  },
  saleDate: {
    fontSize: 12,
    color: colors.textLight,
  },
  saleDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  saleText: {
    fontSize: 14,
    color: colors.text,
  },
  saleFooter: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 10,
    marginBottom: 10,
  },
  saleTotal: {
    fontSize: 16,
    fontWeight: 'bold',
    color: colors.primary,
    textAlign: 'right',
  },
  saleActions: {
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
  modalInput: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    backgroundColor: colors.background,
    color: colors.text,
    marginBottom: 15,
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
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
  modalSaveButton: {
    backgroundColor: colors.primary,
  },
  modalSaveText: {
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