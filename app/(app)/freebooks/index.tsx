import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  Switch,
  KeyboardAvoidingView,
  Platform,
  Keyboard,
  TouchableWithoutFeedback,
  Modal,
  Share,
  RefreshControl,
  Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Sharing from 'expo-sharing';
import * as Print from 'expo-print';
import * as FileSystem from 'expo-file-system';
import { getFreeBooks, saveFreeBook, updateFreeBook, deleteFreeBook } from '../../../utils/storage';
import colors from '../../../constants/colors';
import { useNavigation } from '@react-navigation/native';

// Types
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

// Simple UUID generator function
const generateUUID = (): string => {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
};

export default function FreeBooksScreen() {
  const navigation = useNavigation();
  
  // State variables
  const [freeBooks, setFreeBooks] = useState<FreeBook[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showExportModal, setShowExportModal] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [keyboardOffset] = useState(new Animated.Value(0));
  const [isLoading, setIsLoading] = useState(false);
  
  // Form fields
  const [bookName, setBookName] = useState('');
  const [quantity, setQuantity] = useState('');
  const [recipientName, setRecipientName] = useState('');
  const [recipientArea, setRecipientArea] = useState('');
  const [response, setResponse] = useState('');
  const [notes, setNotes] = useState('');
  const [distributed, setDistributed] = useState(false);
  
  // Refs for input focus
  const quantityInputRef = useRef<TextInput>(null);
  const recipientNameInputRef = useRef<TextInput>(null);
  const recipientAreaInputRef = useRef<TextInput>(null);
  const responseInputRef = useRef<TextInput>(null);
  const notesInputRef = useRef<TextInput>(null);
  const scrollViewRef = useRef<ScrollView>(null);

  // Predefined book names for suggestions
  const bookSuggestions = [
    'Biblia Takatifu',
    'Injili ya Mathayo',
    'Injili ya Marko',
    'Injili ya Luka',
    'Injili ya Yohana',
    'Zaburi na Methali',
    'Kitabu cha Kuabudu',
    'Nyimbo za Kanisa',
    'Katekisimu',
    'Vijitabu vya Uinjilisti',
    'Agano Jipya',
    'Zaburi za Daudi',
    'Methali za Sulemani',
    'Maisha ya Yesu',
    'Msamaha na Upendo',
  ];

  // Load data on component mount
  useEffect(() => {
    loadFreeBooks();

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

  // Load free books from storage
  const loadFreeBooks = async () => {
    try {
      setIsLoading(true);
      const data = await getFreeBooks();
      setFreeBooks(data);
    } catch (error) {
      console.error('Error loading free books:', error);
      Alert.alert('Hitilafu', 'Imeshindwa kupakia data');
    } finally {
      setIsLoading(false);
    }
  };

  // Handle pull-to-refresh
  const onRefresh = async () => {
    setRefreshing(true);
    await loadFreeBooks();
    setRefreshing(false);
  };

  // Reset form fields
  const resetForm = () => {
    setBookName('');
    setQuantity('');
    setRecipientName('');
    setRecipientArea('');
    setResponse('');
    setNotes('');
    setDistributed(false);
    setEditingId(null);
    setShowForm(false);
    Keyboard.dismiss();
  };

  // Handle editing a free book
  const handleEditPress = (item: FreeBook) => {
    // Set form fields with the item data
    setBookName(item.bookName);
    setQuantity(item.quantity.toString());
    setRecipientName(item.recipientName || '');
    setRecipientArea(item.recipientArea || '');
    setResponse(item.response || '');
    setNotes(item.notes || '');
    setDistributed(item.distributed);
    setEditingId(item.id);
    setShowForm(true);
    
    // Scroll to top to show the form
    setTimeout(() => {
      scrollViewRef.current?.scrollTo({ y: 0, animated: true });
    }, 100);
  };

  // Handle deleting a free book
  const handleDeletePress = (item: FreeBook) => {
    Alert.alert(
      'Futa Kitabu Bure',
      'Una uhakika unataka kufuta kitabu hiki?',
      [
        { text: 'Ghairi', style: 'cancel' },
        {
          text: 'Futa',
          style: 'destructive',
          onPress: async () => {
            try {
              setIsLoading(true);
              const deleted = await deleteFreeBook(item.id);
              if (deleted) {
                await loadFreeBooks();
                Alert.alert('Naibu', 'Kitabu kimefutwa kwa success');
              } else {
                Alert.alert('Hitilafu', 'Imeshindwa kufuta kitabu');
              }
            } catch (error) {
              console.error('Error deleting free book:', error);
              Alert.alert('Hitilafu', 'Imeshindwa kufuta kitabu');
            } finally {
              setIsLoading(false);
            }
          },
        },
      ]
    );
  };

  // Handle copying a free book
  const handleCopyPress = (item: FreeBook) => {
    // Set form fields with the item data for a new entry
    setBookName(item.bookName);
    setQuantity(item.quantity.toString());
    setRecipientName(item.recipientName || '');
    setRecipientArea(item.recipientArea || '');
    setResponse(item.response || '');
    setNotes(item.notes || '');
    setDistributed(item.distributed);
    setEditingId(null); // This ensures it's treated as a new entry
    setShowForm(true);
    
    // Scroll to top to show the form
    setTimeout(() => {
      scrollViewRef.current?.scrollTo({ y: 0, animated: true });
    }, 100);
  };

  // Handle saving free book (create or update)
  const handleSaveFreeBook = async () => {
    // Validate required fields
    if (!bookName.trim()) {
      Alert.alert('Hitilafu', 'Tafadhali jaza jina la kitabu');
      return;
    }

    if (!quantity.trim()) {
      Alert.alert('Hitilafu', 'Tafadhali jaza idadi');
      return;
    }

    const quantityNum = parseInt(quantity);
    if (isNaN(quantityNum) || quantityNum <= 0) {
      Alert.alert('Hitilafu', 'Tafadhali weka idadi sahihi (namba)');
      return;
    }

    try {
      setIsLoading(true);

      const freeBookData: FreeBook = {
        id: editingId || generateUUID(),
        bookName: bookName.trim(),
        quantity: quantityNum,
        recipientName: recipientName.trim() || undefined,
        recipientArea: recipientArea.trim() || undefined,
        response: response.trim() || undefined,
        notes: notes.trim() || undefined,
        distributed,
        date: editingId 
          ? (freeBooks.find(b => b.id === editingId)?.date || new Date().toISOString().split('T')[0])
          : new Date().toISOString().split('T')[0],
      };

      let success = false;

      if (editingId) {
        // Update existing book
        success = await updateFreeBook(freeBookData);
        if (success) {
          Alert.alert('Naibu', 'Taarifa zimebadilishwa kwa success');
        }
      } else {
        // Save new book
        success = await saveFreeBook(freeBookData);
        if (success) {
          Alert.alert('Naibu', 'Kitabu kimehifadhiwa kwa success');
        }
      }

      if (success) {
        // Reload books to get updated list
        await loadFreeBooks();
        // Reset form and close it
        resetForm();
      } else {
        Alert.alert('Hitilafu', 'Imeshindwa kuhifadhi taarifa');
      }
    } catch (error) {
      console.error('Error saving free book:', error);
      Alert.alert('Hitilafu', 'Imeshindwa kuhifadhi taarifa: ' + (error as Error).message);
    } finally {
      setIsLoading(false);
    }
  };

  // Handle distribution status toggle
  const handleDistributionToggle = async (item: FreeBook) => {
    Alert.alert(
      'Badilisha Hali',
      `Una uhakika unataka kubadilisha hali ya usambazaji?`,
      [
        { text: 'Ghairi', style: 'cancel' },
        {
          text: 'Badilisha',
          onPress: async () => {
            try {
              setIsLoading(true);
              const updatedItem = { 
                ...item, 
                distributed: !item.distributed 
              };
              
              const success = await updateFreeBook(updatedItem);
              if (success) {
                await loadFreeBooks();
              } else {
                Alert.alert('Hitilafu', 'Imeshindwa kubadilisha hali');
              }
            } catch (error) {
              console.error('Error updating status:', error);
              Alert.alert('Hitilafu', 'Imeshindwa kubadilisha hali');
            } finally {
              setIsLoading(false);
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

    const distributedBooks = filteredFreeBooks.filter(b => b.distributed);
    const undeliveredBooks = filteredFreeBooks.filter(b => !b.distributed);
    
    const totalBooksCount = filteredFreeBooks.reduce((sum, book) => sum + book.quantity, 0);
    const totalDistributed = distributedBooks.reduce((sum, book) => sum + book.quantity, 0);
    const totalUndelivered = undeliveredBooks.reduce((sum, book) => sum + book.quantity, 0);
    const totalRecipients = distributedBooks.length;

    const distributedRows = distributedBooks.map(item => `
      <tr>
        <td>${item.bookName}</td>
        <td>${item.quantity}</td>
        <td>${item.recipientName || '-'}</td>
        <td>${item.recipientArea || '-'}</td>
        <td>${item.response || '-'}</td>
        <td>${item.date}</td>
      </tr>
    `).join('');

    const undeliveredRows = undeliveredBooks.map(item => `
      <tr>
        <td>${item.bookName}</td>
        <td>${item.quantity}</td>
        <td>${item.date}</td>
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
              color: #F57C00;
              text-align: center;
              margin-bottom: 10px;
              font-size: 28px;
            }
            h2 {
              color: #E65100;
              border-bottom: 2px solid #F57C00;
              padding-bottom: 8px;
              margin-top: 25px;
            }
            .header {
              text-align: center;
              margin-bottom: 30px;
              background-color: #FFF3E0;
              padding: 20px;
              border-radius: 8px;
            }
            .summary-grid {
              display: grid;
              grid-template-columns: repeat(4, 1fr);
              gap: 15px;
              margin: 20px 0;
            }
            .summary-card {
              background-color: #FFF3E0;
              padding: 20px;
              border-radius: 8px;
              text-align: center;
            }
            .summary-card h3 {
              margin: 0;
              color: #F57C00;
              font-size: 14px;
            }
            .summary-card .number {
              font-size: 36px;
              font-weight: bold;
              color: #E65100;
              margin-top: 5px;
            }
            table {
              width: 100%;
              border-collapse: collapse;
              margin: 15px 0;
            }
            th {
              background-color: #F57C00;
              color: white;
              padding: 12px;
              text-align: left;
            }
            td {
              border: 1px solid #FFE0B2;
              padding: 10px;
            }
            tr:nth-child(even) {
              background-color: #FFF3E0;
            }
            .distributed-section {
              margin-top: 30px;
            }
            .undelivered-section {
              margin-top: 30px;
              opacity: 0.9;
            }
            .undelivered-section th {
              background-color: #D32F2F;
            }
            .footer {
              text-align: center;
              margin-top: 30px;
              padding-top: 20px;
              border-top: 1px solid #FFE0B2;
              color: #666;
              font-size: 12px;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>📚 RIPOTI YA VITABU BURE</h1>
              <p>Imetolewa: ${date}</p>
            </div>

            <div class="summary-grid">
              <div class="summary-card">
                <h3>Jumla ya Vitabu</h3>
                <div class="number">${totalBooksCount}</div>
              </div>
              <div class="summary-card">
                <h3>Vimesambazwa</h3>
                <div class="number">${totalDistributed}</div>
              </div>
              <div class="summary-card">
                <h3>Hajiasambazwa</h3>
                <div class="number">${totalUndelivered}</div>
              </div>
              <div class="summary-card">
                <h3>Waliosambaziwa</h3>
                <div class="number">${totalRecipients}</div>
              </div>
            </div>

            <div class="distributed-section">
              <h2>✅ VITABU VILIVYOSAMBAZWA</h2>
              <table>
                <thead>
                  <tr>
                    <th>Jina la Kitabu</th>
                    <th>Idadi</th>
                    <th>Jina la Mpokeaji</th>
                    <th>Eneo</th>
                    <th>Mwitikio</th>
                    <th>Tarehe</th>
                  </tr>
                </thead>
                <tbody>
                  ${distributedRows}
                </tbody>
              </table>
            </div>

            ${undeliveredBooks.length > 0 ? `
            <div class="undelivered-section">
              <h2>⏳ VITABU HAVIJASAMBAZWA</h2>
              <table>
                <thead>
                  <tr>
                    <th>Jina la Kitabu</th>
                    <th>Idadi</th>
                    <th>Tarehe</th>
                  </tr>
                </thead>
                <tbody>
                  ${undeliveredRows}
                </tbody>
              </table>
            </div>
            ` : ''}

            <div class="footer">
              <p>© ${new Date().getFullYear()} HIYO APP - Ripoti ya Vitabu Bure</p>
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
      
      const pdfDirectory = FileSystem.documentDirectory + 'HiyoReports/';
      
      const dirInfo = await FileSystem.getInfoAsync(pdfDirectory);
      if (!dirInfo.exists) {
        await FileSystem.makeDirectoryAsync(pdfDirectory, { intermediates: true });
      }
      
      const fileName = `VitabuBure_${new Date().toISOString().split('T')[0]}_${Date.now()}.pdf`;
      const destinationUri = pdfDirectory + fileName;
      
      await FileSystem.moveAsync({
        from: uri,
        to: destinationUri
      });
      
      Alert.alert(
        'Naibu',
        `Ripoti ya PDF imehifadhiwa kwa success`,
        [
          {
            text: 'Fungua',
            onPress: async () => {
              if (await Sharing.isAvailableAsync()) {
                await Sharing.shareAsync(destinationUri, {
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
      const distributedBooks = filteredFreeBooks.filter(b => b.distributed);
      const undeliveredBooks = filteredFreeBooks.filter(b => !b.distributed);
      
      const totalBooksCount = filteredFreeBooks.reduce((sum, book) => sum + book.quantity, 0);
      const totalDistributed = distributedBooks.reduce((sum, book) => sum + book.quantity, 0);
      const totalUndelivered = undeliveredBooks.reduce((sum, book) => sum + book.quantity, 0);
      const totalRecipients = distributedBooks.length;

      let summary = `📚 RIPOTI YA VITABU BURE\n\n`;
      summary += `Tarehe: ${new Date().toLocaleDateString('sw-TZ')}\n`;
      summary += `Jumla ya Vitabu: ${totalBooksCount}\n`;
      summary += `Vimesambazwa: ${totalDistributed}\n`;
      summary += `Hajiasambazwa: ${totalUndelivered}\n`;
      summary += `Waliosambaziwa: ${totalRecipients}\n\n`;
      
      summary += `✅ VITABU VILIVYOSAMBAZWA:\n`;
      if (distributedBooks.length > 0) {
        distributedBooks.forEach(b => {
          summary += `- ${b.bookName} (${b.quantity}): `;
          summary += `${b.recipientName || 'Hakuna jina'}`;
          if (b.recipientArea) summary += ` - ${b.recipientArea}`;
          if (b.response) summary += ` (Mwitikio: ${b.response})`;
          summary += `\n`;
        });
      } else {
        summary += `Hakuna vitabu vilivyosambazwa\n`;
      }
      
      if (undeliveredBooks.length > 0) {
        summary += `\n⏳ VITABU HAVIJASAMBAZWA:\n`;
        undeliveredBooks.forEach(b => {
          summary += `- ${b.bookName} (${b.quantity})\n`;
        });
      }
      
      await Share.share({
        message: summary,
        title: 'Ripoti ya Vitabu Bure',
      });
    } catch (error) {
      console.error('Error sharing:', error);
      Alert.alert('Hitilafu', 'Imeshindwa kushiriki ripoti');
    }
  };

  // Filter free books based on search query
  const filteredFreeBooks = freeBooks.filter(item => {
    const searchLower = searchQuery.toLowerCase();
    return (
      item.bookName.toLowerCase().includes(searchLower) ||
      (item.recipientName && item.recipientName.toLowerCase().includes(searchLower)) ||
      (item.recipientArea && item.recipientArea.toLowerCase().includes(searchLower)) ||
      (item.response && item.response.toLowerCase().includes(searchLower))
    );
  });

  const distributedBooks = filteredFreeBooks.filter(b => b.distributed);
  const undeliveredBooks = filteredFreeBooks.filter(b => !b.distributed);

  // Calculate totals
  const totalBooks = filteredFreeBooks.reduce((sum, book) => sum + book.quantity, 0);
  const totalDistributed = distributedBooks.reduce((sum, book) => sum + book.quantity, 0);
  const totalUndelivered = undeliveredBooks.reduce((sum, book) => sum + book.quantity, 0);
  const totalRecipients = distributedBooks.length;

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
            <Text style={styles.modalTitle}>Hamisha Taarifa</Text>
            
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

  // Render book suggestions
  const renderBookSuggestions = () => (
    <View style={styles.suggestionsContainer}>
      <Text style={styles.suggestionsLabel}>Mapendekezo ya vitabu:</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.suggestionsScroll}>
        {bookSuggestions.map((suggestion, index) => (
          <TouchableOpacity
            key={index}
            style={styles.suggestionChip}
            onPress={() => setBookName(suggestion)}
          >
            <Text style={styles.suggestionChipText}>{suggestion}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );

  // Render free book card
  const renderFreeBookCard = (item: FreeBook) => (
    <View key={item.id} style={[styles.bookCard, item.distributed && styles.distributedCard]}>
      <View style={styles.bookHeader}>
        <View style={styles.bookTitleContainer}>
          <Text style={styles.bookName}>{item.bookName}</Text>
          <TouchableOpacity onPress={() => handleDistributionToggle(item)}>
            <View style={[
              styles.statusBadge,
              item.distributed ? styles.distributedBadge : styles.undeliveredBadge
            ]}>
              <Text style={styles.statusBadgeText}>
                {item.distributed ? 'Imesambazwa' : 'Hajiasambazwa'}
              </Text>
            </View>
          </TouchableOpacity>
        </View>
        <Text style={styles.bookDate}>{item.date}</Text>
      </View>
      
      <View style={styles.bookStats}>
        <Ionicons name="book-outline" size={16} color={colors.primary} />
        <Text style={styles.bookStatsText}>Idadi: {item.quantity}</Text>
      </View>

      {item.distributed && (
        <>
          {item.recipientName && (
            <View style={styles.infoRow}>
              <Ionicons name="person-outline" size={14} color={colors.textLight} />
              <Text style={styles.infoLabel}>Jina la Mpokeaji: </Text>
              <Text style={styles.infoText}>{item.recipientName}</Text>
            </View>
          )}
          
          {item.recipientArea && (
            <View style={styles.infoRow}>
              <Ionicons name="location-outline" size={14} color={colors.textLight} />
              <Text style={styles.infoLabel}>Eneo: </Text>
              <Text style={styles.infoText}>{item.recipientArea}</Text>
            </View>
          )}
          
          {item.response && (
            <View style={styles.infoRow}>
              <Ionicons name="chatbubble-outline" size={14} color={colors.textLight} />
              <Text style={styles.infoLabel}>Mwitikio: </Text>
              <Text style={styles.infoText}>{item.response}</Text>
            </View>
          )}
        </>
      )}

      {item.notes && (
        <View style={styles.infoRow}>
          <Ionicons name="document-text-outline" size={14} color={colors.textLight} />
          <Text style={styles.infoLabel}>Maelezo: </Text>
          <Text style={styles.infoText}>{item.notes}</Text>
        </View>
      )}

      {/* Action Buttons */}
      <View style={styles.bookActions}>
        <TouchableOpacity
          style={[styles.actionButton, styles.copyButton]}
          onPress={() => handleCopyPress(item)}
        >
          <Ionicons name="copy-outline" size={16} color="#fff" />
          <Text style={styles.actionButtonText}>Nakili</Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={[styles.actionButton, styles.editButton]}
          onPress={() => handleEditPress(item)}
        >
          <Ionicons name="pencil-outline" size={16} color="#fff" />
          <Text style={styles.actionButtonText}>Hariri</Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={[styles.actionButton, styles.deleteButton]}
          onPress={() => handleDeletePress(item)}
        >
          <Ionicons name="trash-outline" size={16} color="#fff" />
          <Text style={styles.actionButtonText}>Futa</Text>
        </TouchableOpacity>
      </View>
    </View>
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
        <Text style={styles.headerTitle}>VITABU BURE</Text>
        <View style={styles.headerButtons}>
          <TouchableOpacity
            style={styles.headerButton}
            onPress={() => setShowExportModal(true)}
            disabled={isLoading}
          >
            <Ionicons name="download-outline" size={24} color="#fff" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Main Content */}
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
              placeholder="Tafuta kwa jina la kitabu, mpokeaji, eneo..."
              placeholderTextColor={colors.textLight}
              returnKeyType="search"
              editable={!isLoading}
            />
            {searchQuery !== '' && (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <Ionicons name="close-circle-outline" size={20} color={colors.textLight} />
              </TouchableOpacity>
            )}
          </View>

          {/* Summary Card */}
          <View style={styles.summaryCard}>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryValue}>{totalBooks}</Text>
              <Text style={styles.summaryLabel}>Jumla ya Vitabu</Text>
            </View>
            <View style={styles.summaryDivider} />
            <View style={styles.summaryItem}>
              <Text style={styles.summaryValue}>{totalDistributed}</Text>
              <Text style={styles.summaryLabel}>Vimesambazwa</Text>
            </View>
            <View style={styles.summaryDivider} />
            <View style={styles.summaryItem}>
              <Text style={styles.summaryValue}>{totalUndelivered}</Text>
              <Text style={styles.summaryLabel}>Hajiasambazwa</Text>
            </View>
            <View style={styles.summaryDivider} />
            <View style={styles.summaryItem}>
              <Text style={styles.summaryValue}>{totalRecipients}</Text>
              <Text style={styles.summaryLabel}>Waliosambaziwa</Text>
            </View>
          </View>

          {/* Add Free Book Button */}
          {!showForm ? (
            <TouchableOpacity 
              style={styles.addButton}
              onPress={() => setShowForm(true)}
              activeOpacity={0.8}
              disabled={isLoading}
            >
              <Ionicons name="add-circle-outline" size={24} color="#fff" />
              <Text style={styles.addButtonText}>ONGEZA KITABU BURE</Text>
            </TouchableOpacity>
          ) : (
            <View style={styles.formContainer}>
              <Text style={styles.formTitle}>
                {editingId ? 'HARIRI KITABU BURE' : 'KITABU BURE KIPYA'}
              </Text>

              <View style={styles.inputContainer}>
                <Text style={styles.label}>Jina la Kitabu *</Text>
                <TextInput
                  style={styles.input}
                  value={bookName}
                  onChangeText={setBookName}
                  placeholder="Weka jina la kitabu"
                  placeholderTextColor={colors.textLight}
                  returnKeyType="next"
                  onSubmitEditing={() => quantityInputRef.current?.focus()}
                  editable={!isLoading}
                />
              </View>

              {renderBookSuggestions()}

              <View style={styles.inputContainer}>
                <Text style={styles.label}>Idadi *</Text>
                <TextInput
                  ref={quantityInputRef}
                  style={styles.input}
                  value={quantity}
                  onChangeText={setQuantity}
                  keyboardType="numeric"
                  placeholder="Weka idadi"
                  placeholderTextColor={colors.textLight}
                  returnKeyType="next"
                  onSubmitEditing={() => recipientNameInputRef.current?.focus()}
                  editable={!isLoading}
                />
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.label}>Jina la Mpokeaji</Text>
                <TextInput
                  ref={recipientNameInputRef}
                  style={styles.input}
                  value={recipientName}
                  onChangeText={setRecipientName}
                  placeholder="Weka jina la mpokeaji"
                  placeholderTextColor={colors.textLight}
                  returnKeyType="next"
                  onSubmitEditing={() => recipientAreaInputRef.current?.focus()}
                  editable={!isLoading}
                />
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.label}>Eneo la Mpokeaji</Text>
                <TextInput
                  ref={recipientAreaInputRef}
                  style={styles.input}
                  value={recipientArea}
                  onChangeText={setRecipientArea}
                  placeholder="Weka eneo (mtaa/kijiji)"
                  placeholderTextColor={colors.textLight}
                  returnKeyType="next"
                  onSubmitEditing={() => responseInputRef.current?.focus()}
                  editable={!isLoading}
                />
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.label}>Mwitikio wa Mpokeaji</Text>
                <TextInput
                  ref={responseInputRef}
                  style={styles.input}
                  value={response}
                  onChangeText={setResponse}
                  placeholder="Weka mwitikio (mf: Alipokea kwa furaha, Alikataa...)"
                  placeholderTextColor={colors.textLight}
                  returnKeyType="next"
                  onSubmitEditing={() => notesInputRef.current?.focus()}
                  editable={!isLoading}
                />
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.label}>Maelezo ya Ziada</Text>
                <TextInput
                  ref={notesInputRef}
                  style={[styles.input, styles.textArea]}
                  value={notes}
                  onChangeText={setNotes}
                  placeholder="Weka maelezo ya ziada..."
                  placeholderTextColor={colors.textLight}
                  multiline
                  numberOfLines={3}
                  textAlignVertical="top"
                  returnKeyType="done"
                  editable={!isLoading}
                />
              </View>

              <View style={styles.switchContainer}>
                <Text style={styles.label}>Imesambazwa?</Text>
                <Switch
                  value={distributed}
                  onValueChange={setDistributed}
                  trackColor={{ false: colors.border, true: colors.success }}
                  thumbColor={distributed ? '#fff' : '#f4f3f4'}
                  disabled={isLoading}
                />
              </View>

              <View style={styles.formButtons}>
                <TouchableOpacity 
                  style={[styles.formButton, styles.cancelButton]}
                  onPress={resetForm}
                  disabled={isLoading}
                >
                  <Text style={styles.cancelButtonText}>Ghairi</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={[styles.formButton, styles.saveButton]}
                  onPress={handleSaveFreeBook}
                  disabled={isLoading}
                >
                  <Text style={styles.saveButtonText}>
                    {editingId ? 'Badilisha' : 'Hifadhi'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {/* Distributed Books */}
          <View style={styles.listContainer}>
            <Text style={styles.listTitle}>Vitabu Vilivyosambazwa</Text>
            
            {distributedBooks.length === 0 ? (
              <Text style={styles.emptyText}>Hakuna vitabu vilivyosambazwa</Text>
            ) : (
              distributedBooks.map(item => renderFreeBookCard(item))
            )}
          </View>

          {/* Undelivered Books */}
          {undeliveredBooks.length > 0 && (
            <View style={styles.listContainer}>
              <Text style={[styles.listTitle, { color: colors.warning }]}>
                Vitabu Havijasambazwa
              </Text>
              
              {undeliveredBooks.map(item => renderFreeBookCard(item))}
            </View>
          )}

          {/* Loading indicator */}
          {isLoading && (
            <View style={styles.loadingContainer}>
              <Text style={styles.loadingText}>Inapakia...</Text>
            </View>
          )}

          {/* Bottom padding for keyboard */}
          <Animated.View style={{ height: keyboardOffset }} />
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
    padding: 15,
    borderRadius: 10,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    flexWrap: 'wrap',
  },
  summaryItem: {
    alignItems: 'center',
    flex: 1,
    minWidth: 70,
  },
  summaryDivider: {
    width: 1,
    height: 40,
    backgroundColor: colors.border,
  },
  summaryValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: colors.primary,
  },
  summaryLabel: {
    fontSize: 10,
    color: colors.textLight,
    marginTop: 5,
    textAlign: 'center',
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
  suggestionsContainer: {
    marginBottom: 15,
  },
  suggestionsLabel: {
    fontSize: 12,
    color: colors.textLight,
    marginBottom: 5,
  },
  suggestionsScroll: {
    flexDirection: 'row',
  },
  suggestionChip: {
    backgroundColor: colors.accent + '20',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    marginRight: 8,
    borderWidth: 1,
    borderColor: colors.accent + '40',
  },
  suggestionChipText: {
    color: colors.accent,
    fontSize: 12,
  },
  switchContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: colors.border,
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
  bookCard: {
    backgroundColor: colors.background,
    padding: 15,
    borderRadius: 8,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  distributedCard: {
    borderLeftWidth: 4,
    borderLeftColor: colors.success,
  },
  bookHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  bookTitleContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  bookName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: colors.text,
    marginRight: 8,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  distributedBadge: {
    backgroundColor: colors.success,
  },
  undeliveredBadge: {
    backgroundColor: colors.warning,
  },
  statusBadgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: 'bold',
  },
  bookDate: {
    fontSize: 11,
    color: colors.textLight,
  },
  bookStats: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  bookStatsText: {
    marginLeft: 5,
    color: colors.text,
    fontSize: 14,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
    flexWrap: 'wrap',
  },
  infoLabel: {
    fontSize: 13,
    color: colors.textLight,
    fontWeight: '500',
    marginLeft: 4,
  },
  infoText: {
    fontSize: 13,
    color: colors.text,
  },
  bookActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 10,
    marginTop: 5,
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