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
import { File, Directory, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as Print from 'expo-print';
import { getFollowUps, saveFollowUp, updateFollowUp, deleteFollowUp } from '../../../utils/storage';
import colors from '../../../constants/colors';
import { useNavigation } from '@react-navigation/native';

// Types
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

// Simple UUID generator function
const generateUUID = (): string => {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
};

export default function FollowUpScreen() {
  const navigation = useNavigation();
  
  // State variables
  const [followUps, setFollowUps] = useState<FollowUp[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingFollowUp, setEditingFollowUp] = useState<FollowUp | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showExportModal, setShowExportModal] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [keyboardOffset] = useState(new Animated.Value(0));
  
  // Form fields
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [area, setArea] = useState('');
  const [response, setResponse] = useState('');
  const [progress, setProgress] = useState('');
  const [notes, setNotes] = useState('');
  const [returned, setReturned] = useState(false);
  
  // Refs for input focus
  const phoneInputRef = useRef<TextInput>(null);
  const areaInputRef = useRef<TextInput>(null);
  const responseInputRef = useRef<TextInput>(null);
  const progressInputRef = useRef<TextInput>(null);
  const notesInputRef = useRef<TextInput>(null);
  const scrollViewRef = useRef<ScrollView>(null);

  // Load data on component mount
  useEffect(() => {
    loadFollowUps();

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

  // Load follow-ups from storage
  const loadFollowUps = async () => {
    try {
      const data = await getFollowUps();
      setFollowUps(data);
    } catch (error) {
      console.error('Error loading follow-ups:', error);
      Alert.alert('Hitilafu', 'Imeshindwa kupakia data');
    }
  };

  // Handle pull-to-refresh
  const onRefresh = async () => {
    setRefreshing(true);
    await loadFollowUps();
    setRefreshing(false);
  };

  // Reset form fields
  const resetForm = () => {
    setName('');
    setPhone('');
    setArea('');
    setResponse('');
    setProgress('');
    setNotes('');
    setReturned(false);
    setEditingFollowUp(null);
    setShowForm(false);
    Keyboard.dismiss();
  };

  // Handle editing a follow-up
  const handleEditFollowUp = (item: FollowUp) => {
    setEditingFollowUp(item);
    setName(item.name);
    setPhone(item.phone || '');
    setArea(item.area);
    setResponse(item.response);
    setProgress(item.progress);
    setNotes(item.notes || '');
    setReturned(item.returned);
    setShowForm(true);
    scrollViewRef.current?.scrollTo({ y: 0, animated: true });
  };

  // Handle deleting a follow-up
  const handleDeleteFollowUp = (item: FollowUp) => {
    Alert.alert(
      'Futa Mfuatiliaji',
      'Una uhakika unataka kufuta mfuatiliaji huyu?',
      [
        { text: 'Ghairi', style: 'cancel' },
        {
          text: 'Futa',
          style: 'destructive',
          onPress: async () => {
            try {
              const deleted = await deleteFollowUp(item.id);
              if (deleted) {
                Alert.alert('Naibu', 'Mfuatiliaji amefutwa');
                await loadFollowUps();
              } else {
                Alert.alert('Hitilafu', 'Imeshindwa kufuta mfuatiliaji');
              }
            } catch (error) {
              console.error('Error deleting follow-up:', error);
              Alert.alert('Hitilafu', 'Imeshindwa kufuta mfuatiliaji');
            }
          },
        },
      ]
    );
  };

  // Handle copying a follow-up
  const handleCopyFollowUp = (item: FollowUp) => {
    setName(item.name);
    setPhone(item.phone || '');
    setArea(item.area);
    setResponse(item.response);
    setProgress(item.progress);
    setNotes(item.notes || '');
    setReturned(item.returned);
    setEditingFollowUp(null);
    setShowForm(true);
    scrollViewRef.current?.scrollTo({ y: 0, animated: true });
  };

  // Handle saving follow-up (create or update)
  const handleSaveFollowUp = async () => {
    if (!name || !area || !response || !progress) {
      Alert.alert('Hitilafu', 'Tafadhali jaza jina, eneo, mwitikio na maendeleo');
      return;
    }

    const newFollowUp: FollowUp = {
      id: editingFollowUp ? editingFollowUp.id : generateUUID(),
      name,
      phone,
      area,
      response,
      progress,
      notes: notes || undefined,
      returned,
      lastContact: editingFollowUp ? editingFollowUp.lastContact : new Date().toISOString().split('T')[0],
    };

    try {
      let saved: boolean;
      if (editingFollowUp) {
        saved = await updateFollowUp(newFollowUp);
      } else {
        saved = await saveFollowUp(newFollowUp);
      }
      
      if (saved) {
        Alert.alert('Naibu', editingFollowUp ? 'Taarifa zimebadilishwa' : 'Taarifa zimehifadhiwa');
        resetForm();
        await loadFollowUps();
      } else {
        Alert.alert('Hitilafu', 'Imeshindwa kuhifadhi taarifa');
      }
    } catch (error) {
      console.error('Error saving follow-up:', error);
      Alert.alert('Hitilafu', 'Imeshindwa kuhifadhi taarifa');
    }
  };

  // Handle return status toggle
  const handleReturnToggle = (item: FollowUp) => {
    Alert.alert(
      'Badilisha Hali',
      `Una uhakika unataka kubadilisha hali ya ${item.name}?`,
      [
        { text: 'Ghairi', style: 'cancel' },
        {
          text: 'Badilisha',
          onPress: async () => {
            try {
              const updatedItem = { ...item, returned: !item.returned };
              const saved = await updateFollowUp(updatedItem);
              if (saved) {
                await loadFollowUps();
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

    const activeRows = activeFollowUps.map(item => `
      <tr>
        <td>${item.name}</td>
        <td>${item.phone || '-'}</td>
        <td>${item.area}</td>
        <td>${item.response}</td>
        <td>${item.progress}</td>
        <td>${item.lastContact}</td>
      </tr>
    `).join('');

    const returnedRows = returnedFollowUps.map(item => `
      <tr>
        <td>${item.name}</td>
        <td>${item.phone || '-'}</td>
        <td>${item.area}</td>
        <td>${item.response}</td>
        <td>${item.lastContact}</td>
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
              grid-template-columns: repeat(2, 1fr);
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
            .returned-section {
              margin-top: 30px;
              opacity: 0.8;
            }
            .returned-section th {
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
              <h1>👥 RIPOTI YA WAFUATILIAJI</h1>
              <p>Imetolewa: ${date}</p>
            </div>

            <div class="summary-grid">
              <div class="summary-card">
                <h3>Wanaofuatiliwa</h3>
                <div class="number">${activeFollowUps.length}</div>
              </div>
              <div class="summary-card">
                <h3>Waliorudi Nyuma</h3>
                <div class="number">${returnedFollowUps.length}</div>
              </div>
            </div>

            <h2>📋 WANAOFUATILIWA</h2>
            <table>
              <thead>
                <tr>
                  <th>Jina</th>
                  <th>Simu</th>
                  <th>Eneo</th>
                  <th>Mwitikio</th>
                  <th>Maendeleo</th>
                  <th>Mawasiliano ya Mwisho</th>
                </tr>
              </thead>
              <tbody>
                ${activeRows}
              </tbody>
            </table>

            ${returnedFollowUps.length > 0 ? `
            <div class="returned-section">
              <h2>⚠️ WALIORUDI NYUMA</h2>
              <table>
                <thead>
                  <tr>
                    <th>Jina</th>
                    <th>Simu</th>
                    <th>Eneo</th>
                    <th>Mwitikio</th>
                    <th>Mawasiliano ya Mwisho</th>
                  </tr>
                </thead>
                <tbody>
                  ${returnedRows}
                </tbody>
              </table>
            </div>
            ` : ''}

            <div class="footer">
              <p>© ${new Date().getFullYear()} HIYO APP - Ripoti ya Wafuatiliaji</p>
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
      
      const fileName = `Wafuatiliaji_${new Date().toISOString().split('T')[0]}_${Date.now()}.pdf`;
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
      const summary = `RIPOTI YA WAFUATILIAJI\n\n` +
        `Tarehe: ${new Date().toLocaleDateString('sw-TZ')}\n` +
        `Wanaofuatiliwa: ${activeFollowUps.length}\n` +
        `Waliorudi Nyuma: ${returnedFollowUps.length}\n\n` +
        `WANAOFUATILIWA:\n` +
        activeFollowUps.map(f => 
          `- ${f.name} (${f.area}): ${f.response} - ${f.progress}`
        ).join('\n') + '\n\n' +
        (returnedFollowUps.length > 0 ? `WALIORUDI NYUMA:\n` +
        returnedFollowUps.map(f => 
          `- ${f.name} (${f.area}): ${f.response}`
        ).join('\n') : '');
      
      await Share.share({
        message: summary,
        title: 'Ripoti ya Wafuatiliaji',
      });
    } catch (error) {
      console.error('Error sharing:', error);
      Alert.alert('Hitilafu', 'Imeshindwa kushiriki ripoti');
    }
  };

  // Filter follow-ups based on search query
  const filteredFollowUps = followUps.filter(item =>
    item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    item.area.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (item.phone && item.phone.includes(searchQuery))
  );

  const activeFollowUps = filteredFollowUps.filter(f => !f.returned);
  const returnedFollowUps = filteredFollowUps.filter(f => f.returned);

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

  // Render follow-up card
  const renderFollowUpCard = (item: FollowUp, isReturned: boolean = false) => (
    <View key={item.id} style={[styles.followUpCard, isReturned && styles.returnedCard]}>
      <View style={styles.followUpHeader}>
        <View style={styles.followUpTitleContainer}>
          <Text style={styles.followUpName}>{item.name}</Text>
          <TouchableOpacity onPress={() => handleReturnToggle(item)}>
            <View style={[
              styles.returnBadge,
              item.returned ? styles.returnedBadge : styles.activeBadge
            ]}>
              <Text style={styles.returnBadgeText}>
                {item.returned ? 'Amerudi Nyuma' : 'Anafuatiliwa'}
              </Text>
            </View>
          </TouchableOpacity>
        </View>
        <Text style={styles.followUpDate}>{item.lastContact}</Text>
      </View>
      
      <Text style={styles.followUpArea}>Eneo: {item.area}</Text>
      {item.phone ? (
        <Text style={styles.followUpPhone}>Simu: {item.phone}</Text>
      ) : null}
      
      <View style={styles.followUpTags}>
        <View style={[styles.tag, styles.responseTag]}>
          <Text style={styles.tagText}>Mwitikio: {item.response}</Text>
        </View>
        {!isReturned && (
          <View style={[styles.tag, styles.progressTag]}>
            <Text style={styles.tagText}>Maendeleo: {item.progress}</Text>
          </View>
        )}
      </View>

      {item.notes ? (
        <Text style={styles.followUpNotes}>{item.notes}</Text>
      ) : null}

      {/* Action Buttons */}
      <View style={styles.followUpActions}>
        <TouchableOpacity
          style={[styles.actionButton, styles.copyButton]}
          onPress={() => handleCopyFollowUp(item)}
        >
          <Ionicons name="copy-outline" size={16} color="#fff" />
          <Text style={styles.actionButtonText}>Nakili</Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={[styles.actionButton, styles.editButton]}
          onPress={() => handleEditFollowUp(item)}
        >
          <Ionicons name="pencil-outline" size={16} color="#fff" />
          <Text style={styles.actionButtonText}>Hariri</Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={[styles.actionButton, styles.deleteButton]}
          onPress={() => handleDeleteFollowUp(item)}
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
        <Text style={styles.headerTitle}>WAFUATILIAJI</Text>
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
              placeholder="Tafuta kwa jina, eneo au simu..."
              placeholderTextColor={colors.textLight}
              returnKeyType="search"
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
              <Text style={styles.summaryValue}>{activeFollowUps.length}</Text>
              <Text style={styles.summaryLabel}>Wanaofuatiliwa</Text>
            </View>
            <View style={styles.summaryDivider} />
            <View style={styles.summaryItem}>
              <Text style={styles.summaryValue}>{returnedFollowUps.length}</Text>
              <Text style={styles.summaryLabel}>Waliorudi Nyuma</Text>
            </View>
          </View>

          {/* Add Follow Up Button */}
          {!showForm ? (
            <TouchableOpacity 
              style={styles.addButton}
              onPress={() => setShowForm(true)}
              activeOpacity={0.8}
            >
              <Ionicons name="add-circle-outline" size={24} color="#fff" />
              <Text style={styles.addButtonText}>ONGEZA MFUATILIAJI</Text>
            </TouchableOpacity>
          ) : (
            <View style={styles.formContainer}>
              <Text style={styles.formTitle}>
                {editingFollowUp ? 'HARIRI MFUATILIAJI' : 'MFUATILIAJI MPYA'}
              </Text>

              <View style={styles.inputContainer}>
                <Text style={styles.label}>Jina *</Text>
                <TextInput
                  style={styles.input}
                  value={name}
                  onChangeText={setName}
                  placeholder="Weka jina kamili"
                  placeholderTextColor={colors.textLight}
                  returnKeyType="next"
                  onSubmitEditing={() => phoneInputRef.current?.focus()}
                />
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.label}>Namba ya Simu</Text>
                <TextInput
                  ref={phoneInputRef}
                  style={styles.input}
                  value={phone}
                  onChangeText={setPhone}
                  keyboardType="phone-pad"
                  placeholder="Weka namba ya simu"
                  placeholderTextColor={colors.textLight}
                  returnKeyType="next"
                  onSubmitEditing={() => areaInputRef.current?.focus()}
                />
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.label}>Eneo *</Text>
                <TextInput
                  ref={areaInputRef}
                  style={styles.input}
                  value={area}
                  onChangeText={setArea}
                  placeholder="Weka eneo (mtaa/kijiji)"
                  placeholderTextColor={colors.textLight}
                  returnKeyType="next"
                  onSubmitEditing={() => responseInputRef.current?.focus()}
                />
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.label}>Mwitikio *</Text>
                <TextInput
                  ref={responseInputRef}
                  style={styles.input}
                  value={response}
                  onChangeText={setResponse}
                  placeholder="Weka mwitikio (mf: Alipokea kwa furaha, Alikataa...)"
                  placeholderTextColor={colors.textLight}
                  returnKeyType="next"
                  onSubmitEditing={() => progressInputRef.current?.focus()}
                />
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.label}>Maendeleo *</Text>
                <TextInput
                  ref={progressInputRef}
                  style={styles.input}
                  value={progress}
                  onChangeText={setProgress}
                  placeholder="Weka maendeleo (mf: Anasoma Biblia, Anahudhuria...)"
                  placeholderTextColor={colors.textLight}
                  returnKeyType="next"
                  onSubmitEditing={() => notesInputRef.current?.focus()}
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
                  onSubmitEditing={handleSaveFollowUp}
                />
              </View>

              <View style={styles.switchContainer}>
                <Text style={styles.label}>Amerudi Nyuma?</Text>
                <Switch
                  value={returned}
                  onValueChange={setReturned}
                  trackColor={{ false: colors.border, true: colors.error }}
                  thumbColor={returned ? '#fff' : '#f4f3f4'}
                />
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
                  onPress={handleSaveFollowUp}
                >
                  <Text style={styles.saveButtonText}>
                    {editingFollowUp ? 'Badilisha' : 'Hifadhi'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {/* Active Follow Ups */}
          <View style={styles.listContainer}>
            <Text style={styles.listTitle}>Wanaofuatiliwa</Text>
            
            {activeFollowUps.length === 0 ? (
              <Text style={styles.emptyText}>Hakuna wanaofuatiliwa</Text>
            ) : (
              activeFollowUps.map(item => renderFollowUpCard(item, false))
            )}
          </View>

          {/* Returned Follow Ups */}
          {returnedFollowUps.length > 0 && (
            <View style={styles.listContainer}>
              <Text style={[styles.listTitle, { color: colors.error }]}>
                Waliorudi Nyuma
              </Text>
              
              {returnedFollowUps.map(item => renderFollowUpCard(item, true))}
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
    padding: 20,
    borderRadius: 10,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  summaryItem: {
    alignItems: 'center',
    flex: 1,
  },
  summaryDivider: {
    width: 1,
    height: 40,
    backgroundColor: colors.border,
  },
  summaryValue: {
    fontSize: 28,
    fontWeight: 'bold',
    color: colors.primary,
  },
  summaryLabel: {
    fontSize: 12,
    color: colors.textLight,
    marginTop: 5,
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
  followUpCard: {
    backgroundColor: colors.background,
    padding: 15,
    borderRadius: 8,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  returnedCard: {
    opacity: 0.8,
    borderLeftWidth: 4,
    borderLeftColor: colors.error,
  },
  followUpHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  followUpTitleContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  followUpName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: colors.text,
    marginRight: 8,
  },
  returnBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  activeBadge: {
    backgroundColor: colors.success,
  },
  returnedBadge: {
    backgroundColor: colors.error,
  },
  returnBadgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: 'bold',
  },
  followUpDate: {
    fontSize: 11,
    color: colors.textLight,
  },
  followUpArea: {
    fontSize: 14,
    color: colors.text,
    marginBottom: 2,
  },
  followUpPhone: {
    fontSize: 13,
    color: colors.textLight,
    marginBottom: 8,
  },
  followUpTags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 5,
    marginBottom: 10,
  },
  tag: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 15,
    marginRight: 8,
    marginBottom: 5,
  },
  responseTag: {
    backgroundColor: colors.accent + '20',
  },
  progressTag: {
    backgroundColor: colors.secondary + '20',
  },
  tagText: {
    fontSize: 11,
    color: colors.text,
  },
  followUpNotes: {
    fontSize: 13,
    color: colors.text,
    fontStyle: 'italic',
    marginBottom: 10,
    padding: 8,
    backgroundColor: colors.surface,
    borderRadius: 5,
  },
  followUpActions: {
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