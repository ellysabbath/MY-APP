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
import 'react-native-get-random-values';
import * as uuid from 'react-native-uuid';
import { getVisits, saveVisit, updateVisit, deleteVisit } from '../../../utils/storage';
import colors from '../../../constants/colors';
import { useNavigation } from '@react-navigation/native';

// Types
interface Contact {
  id: string;
  name: string;
  phone: string;
  area: string;
}

interface Visit {
  id: string;
  area: string;
  houseNumber?: string;
  peopleCount: number;
  date: string;
  contacts: Contact[];
  notes?: string;
}

// Simple UUID generator function as fallback
const generateUUID = (): string => {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
};

export default function VisitsScreen() {
  const navigation = useNavigation();
  
  // State variables
  const [visits, setVisits] = useState<Visit[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [showContactForm, setShowContactForm] = useState(false);
  const [editingVisit, setEditingVisit] = useState<Visit | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showExportModal, setShowExportModal] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  
  // Visit form
  const [area, setArea] = useState('');
  const [houseNumber, setHouseNumber] = useState('');
  const [peopleCount, setPeopleCount] = useState('');
  const [notes, setNotes] = useState('');
  
  // Contact form
  const [contactName, setContactName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactArea, setContactArea] = useState('');
  const [contacts, setContacts] = useState<Contact[]>([]);
  
  const scrollViewRef = useRef<ScrollView>(null);

  // Load data on component mount
  useEffect(() => {
    loadVisits();
  }, []);

  // Load visits from storage
  const loadVisits = async () => {
    try {
      const data = await getVisits();
      setVisits(data);
    } catch (error) {
      console.error('Error loading visits:', error);
      Alert.alert('Hitilafu', 'Imeshindwa kupakia ziara');
    }
  };

  // Handle pull-to-refresh
  const onRefresh = async () => {
    setRefreshing(true);
    await loadVisits();
    setRefreshing(false);
  };

  // Reset form fields
  const resetForm = () => {
    setArea('');
    setHouseNumber('');
    setPeopleCount('');
    setNotes('');
    setContacts([]);
    setEditingVisit(null);
    setShowForm(false);
    Keyboard.dismiss();
  };

  // Add a new contact to the list
  const addContact = () => {
    if (!contactName || !contactArea) {
      Alert.alert('Hitilafu', 'Tafadhali jaza jina na eneo');
      return;
    }

    // Try to use uuid, fallback to generateUUID if it fails
    let newId: string;
    try {
      newId = uuid.v4() as string;
    } catch (error) {
      console.log('UUID generation failed, using fallback');
      newId = generateUUID();
    }

    const newContact: Contact = {
      id: newId,
      name: contactName,
      phone: contactPhone,
      area: contactArea,
    };

    setContacts([...contacts, newContact]);
    setContactName('');
    setContactPhone('');
    setContactArea('');
    setShowContactForm(false);
  };

  // Remove a contact from the list
  const removeContact = (id: string) => {
    setContacts(contacts.filter(c => c.id !== id));
  };

  // Handle editing a visit
  const handleEditVisit = (visit: Visit) => {
    setEditingVisit(visit);
    setArea(visit.area);
    setHouseNumber(visit.houseNumber || '');
    setPeopleCount(visit.peopleCount.toString());
    setNotes(visit.notes || '');
    setContacts(visit.contacts || []);
    setShowForm(true);
    scrollViewRef.current?.scrollTo({ y: 0, animated: true });
  };

  // Handle deleting a visit
  const handleDeleteVisit = (visit: Visit) => {
    Alert.alert(
      'Futa Ziara',
      'Una uhakika unataka kufuta ziara hii?',
      [
        { text: 'Ghairi', style: 'cancel' },
        {
          text: 'Futa',
          style: 'destructive',
          onPress: async () => {
            try {
              const deleted = await deleteVisit(visit.id);
              if (deleted) {
                Alert.alert('Naibu', 'Ziara imefutwa');
                await loadVisits();
              } else {
                Alert.alert('Hitilafu', 'Imeshindwa kufuta ziara');
              }
            } catch (error) {
              console.error('Error deleting visit:', error);
              Alert.alert('Hitilafu', 'Imeshindwa kufuta ziara');
            }
          },
        },
      ]
    );
  };

  // Handle copying a visit
  const handleCopyVisit = (visit: Visit) => {
    setArea(visit.area);
    setHouseNumber(visit.houseNumber || '');
    setPeopleCount(visit.peopleCount.toString());
    setNotes(visit.notes || '');
    setContacts(visit.contacts ? [...visit.contacts] : []);
    setEditingVisit(null);
    setShowForm(true);
    scrollViewRef.current?.scrollTo({ y: 0, animated: true });
  };

  // Handle saving visit (create or update)
  const handleSaveVisit = async () => {
    if (!area || !peopleCount) {
      Alert.alert('Hitilafu', 'Tafadhali jaza eneo na idadi ya watu');
      return;
    }

    const count = parseInt(peopleCount);
    if (count <= 0) {
      Alert.alert('Hitilafu', 'Idadi ya watu lazima iwe zaidi ya 0');
      return;
    }

    // Generate ID for new visit
    let newId: string;
    if (editingVisit) {
      newId = editingVisit.id;
    } else {
      try {
        newId = uuid.v4() as string;
      } catch (error) {
        console.log('UUID generation failed, using fallback');
        newId = generateUUID();
      }
    }

    const newVisit: Visit = {
      id: newId,
      area,
      houseNumber: houseNumber || undefined,
      peopleCount: count,
      date: editingVisit ? editingVisit.date : new Date().toISOString().split('T')[0],
      contacts: contacts,
      notes: notes || undefined,
    };

    try {
      let saved: boolean;
      if (editingVisit) {
        saved = await updateVisit(newVisit);
      } else {
        saved = await saveVisit(newVisit);
      }
      
      if (saved) {
        Alert.alert('Naibu', editingVisit ? 'Ziara imebadilishwa' : 'Ziara imehifadhiwa');
        resetForm();
        await loadVisits();
      } else {
        Alert.alert('Hitilafu', 'Imeshindwa kuhifadhi ziara');
      }
    } catch (error) {
      console.error('Error saving visit:', error);
      Alert.alert('Hitilafu', 'Imeshindwa kuhifadhi ziara');
    }
  };

  // Generate HTML content for PDF
  const generateHTMLContent = (): string => {
    const date = new Date().toLocaleDateString('sw-TZ', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
    
    const visitsRows = filteredVisits.map(visit => `
      <tr>
        <td>${visit.area}</td>
        <td>${visit.houseNumber || '-'}</td>
        <td>${visit.peopleCount}</td>
        <td>${visit.contacts?.length || 0}</td>
        <td>${visit.date}</td>
      </tr>
    `).join('');

    const contactsRows = filteredVisits
      .filter(visit => visit.contacts && visit.contacts.length > 0)
      .map(visit => visit.contacts.map(contact => `
        <tr>
          <td>${contact.name}</td>
          <td>${contact.phone || '-'}</td>
          <td>${contact.area}</td>
          <td>${visit.area}</td>
          <td>${visit.date}</td>
        </tr>
      `).join('')).join('');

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
              color: #1976D2;
              text-align: center;
              margin-bottom: 10px;
              font-size: 28px;
            }
            h2 {
              color: #1565C0;
              border-bottom: 2px solid #1976D2;
              padding-bottom: 8px;
              margin-top: 25px;
            }
            .header {
              text-align: center;
              margin-bottom: 30px;
              background-color: #E3F2FD;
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
              background-color: #E3F2FD;
              padding: 15px;
              border-radius: 8px;
              text-align: center;
            }
            .summary-card h3 {
              margin: 0;
              color: #1976D2;
              font-size: 14px;
            }
            .summary-card .number {
              font-size: 24px;
              font-weight: bold;
              color: #1565C0;
              margin-top: 5px;
            }
            table {
              width: 100%;
              border-collapse: collapse;
              margin: 15px 0;
            }
            th {
              background-color: #1976D2;
              color: white;
              padding: 12px;
              text-align: left;
            }
            td {
              border: 1px solid #BBDEFB;
              padding: 10px;
            }
            tr:nth-child(even) {
              background-color: #F5F5F5;
            }
            .footer {
              text-align: center;
              margin-top: 30px;
              padding-top: 20px;
              border-top: 1px solid #BBDEFB;
              color: #666;
              font-size: 12px;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>📋 RIPOTI YA ZIARA</h1>
              <p>Imetolewa: ${date}</p>
            </div>

            <div class="summary-grid">
              <div class="summary-card">
                <h3>Jumla ya Nyumba</h3>
                <div class="number">${filteredVisits.length}</div>
              </div>
              <div class="summary-card">
                <h3>Jumla ya Watu</h3>
                <div class="number">${totalPeople}</div>
              </div>
              <div class="summary-card">
                <h3>Mawasiliano</h3>
                <div class="number">${totalContacts}</div>
              </div>
              <div class="summary-card">
                <h3>Wastani wa Watu</h3>
                <div class="number">${filteredVisits.length > 0 ? Math.round(totalPeople / filteredVisits.length) : 0}</div>
              </div>
            </div>

            <h2>🏠 ORODHA YA ZIARA</h2>
            <table>
              <thead>
                <tr>
                  <th>Eneo</th>
                  <th>Nyumba #</th>
                  <th>Watu</th>
                  <th>Mawasiliano</th>
                  <th>Tarehe</th>
                </tr>
              </thead>
              <tbody>
                ${visitsRows}
              </tbody>
            </table>

            ${contactsRows ? `
            <h2>📞 MAWASILIANO YOTE</h2>
            <table>
              <thead>
                <tr>
                  <th>Jina</th>
                  <th>Simu</th>
                  <th>Eneo la Mawasiliano</th>
                  <th>Eneo la Ziara</th>
                  <th>Tarehe</th>
                </tr>
              </thead>
              <tbody>
                ${contactsRows}
              </tbody>
            </table>
            ` : ''}

            <div class="footer">
              <p>© ${new Date().getFullYear()} HIYO APP - Ripoti ya Ziara</p>
              <p>Hii ni ripoti rasmi kutoka kwenye mfumo wa HIYO</p>
            </div>
          </div>
        </body>
      </html>
    `;
  };

  // Export to PDF file saved in device storage - FIXED VERSION
  const exportToPDF = async () => {
    try {
      Alert.alert('Tafadhali subiri', 'Inaandaa ripoti ya PDF...');
      
      const htmlContent = generateHTMLContent();
      
      // Generate PDF using expo-print
      const { uri } = await Print.printToFileAsync({
        html: htmlContent,
        base64: false
      });
      
      // Define the directory for PDF storage
      const pdfDirectory = new Directory(Paths.document, 'HiyoReports');
      
      // Check if directory exists before creating
      const dirInfo = await pdfDirectory.exists;
      if (!dirInfo) {
        await pdfDirectory.create();
      }
      
      // Generate filename with timestamp
      const fileName = `Ziara_${new Date().toISOString().split('T')[0]}_${Date.now()}.pdf`;
      const destinationFile = new File(pdfDirectory, fileName);
      
      // Copy the temporary PDF to permanent location
      const tempFile = new File(uri);
      await tempFile.copy(destinationFile);
      
      // Delete the temporary file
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
      const summary = `RIPOTI YA ZIARA\n\n` +
        `Tarehe: ${new Date().toLocaleDateString('sw-TZ')}\n` +
        `Jumla ya Nyumba: ${filteredVisits.length}\n` +
        `Jumla ya Watu: ${totalPeople}\n` +
        `Jumla ya Mawasiliano: ${totalContacts}\n\n` +
        `ORODHA YA ZIARA:\n` +
        filteredVisits.map(v => 
          `- ${v.area}${v.houseNumber ? ` (#${v.houseNumber})` : ''}: ${v.peopleCount} watu (${v.date})`
        ).join('\n');
      
      await Share.share({
        message: summary,
        title: 'Ripoti ya Ziara',
      });
    } catch (error) {
      console.error('Error sharing:', error);
      Alert.alert('Hitilafu', 'Imeshindwa kushiriki ripoti');
    }
  };

  // Filter visits based on search query
  const filteredVisits = visits.filter(visit =>
    visit.area.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (visit.houseNumber && visit.houseNumber.includes(searchQuery)) ||
    visit.contacts?.some(c => 
      c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.phone.includes(searchQuery)
    )
  );

  // Calculate totals
  const totalPeople = filteredVisits.reduce((sum, visit) => sum + visit.peopleCount, 0);
  const totalContacts = filteredVisits.reduce((sum, visit) => 
    sum + (visit.contacts?.length || 0), 0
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
            <Text style={styles.modalTitle}>Hamisha Ziara</Text>
            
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
        <Text style={styles.headerTitle}>ZIARA</Text>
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
              placeholder="Tafuta ziara..."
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
            <View style={styles.summaryItem}>
              <Text style={styles.summaryValue}>{filteredVisits.length}</Text>
              <Text style={styles.summaryLabel}>Nyumba</Text>
            </View>
            <View style={styles.summaryDivider} />
            <View style={styles.summaryItem}>
              <Text style={styles.summaryValue}>{totalPeople}</Text>
              <Text style={styles.summaryLabel}>Watu</Text>
            </View>
            <View style={styles.summaryDivider} />
            <View style={styles.summaryItem}>
              <Text style={styles.summaryValue}>{totalContacts}</Text>
              <Text style={styles.summaryLabel}>Mawasiliano</Text>
            </View>
          </View>

          {/* Add Visit Button */}
          {!showForm ? (
            <TouchableOpacity 
              style={styles.addButton}
              onPress={() => setShowForm(true)}
              activeOpacity={0.8}
            >
              <Ionicons name="add-circle-outline" size={24} color="#fff" />
              <Text style={styles.addButtonText}>ONGEZA ZIARA</Text>
            </TouchableOpacity>
          ) : (
            <View style={styles.formContainer}>
              <Text style={styles.formTitle}>
                {editingVisit ? 'HARIRI ZIARA' : 'ZIARA MPYA'}
              </Text>

              <View style={styles.inputContainer}>
                <Text style={styles.label}>Eneo/Mtaa/Kijiji *</Text>
                <TextInput
                  style={styles.input}
                  value={area}
                  onChangeText={setArea}
                  placeholder="Weka eneo"
                  placeholderTextColor={colors.textLight}
                />
              </View>

              <View style={styles.row}>
                <View style={[styles.inputContainer, { flex: 1, marginRight: 5 }]}>
                  <Text style={styles.label}>Namba ya Nyumba</Text>
                  <TextInput
                    style={styles.input}
                    value={houseNumber}
                    onChangeText={setHouseNumber}
                    placeholder="Weka namba"
                    placeholderTextColor={colors.textLight}
                  />
                </View>

                <View style={[styles.inputContainer, { flex: 1, marginLeft: 5 }]}>
                  <Text style={styles.label}>Idadi ya Watu *</Text>
                  <TextInput
                    style={styles.input}
                    value={peopleCount}
                    onChangeText={setPeopleCount}
                    keyboardType="numeric"
                    placeholder="0"
                    placeholderTextColor={colors.textLight}
                  />
                </View>
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.label}>Maelezo (Hiari)</Text>
                <TextInput
                  style={[styles.input, styles.textArea]}
                  value={notes}
                  onChangeText={setNotes}
                  placeholder="Weka maelezo ya ziada..."
                  placeholderTextColor={colors.textLight}
                  multiline
                  numberOfLines={3}
                  textAlignVertical="top"
                />
              </View>

              {/* Contacts Section */}
              <View style={styles.contactsSection}>
                <Text style={styles.contactsTitle}>Mawasiliano (Hiari)</Text>
                
                {contacts.map((contact) => (
                  <View key={contact.id} style={styles.contactCard}>
                    <View style={styles.contactInfo}>
                      <Text style={styles.contactName}>{contact.name}</Text>
                      <Text style={styles.contactDetail}>{contact.area}</Text>
                      {contact.phone ? (
                        <Text style={styles.contactDetail}>Simu: {contact.phone}</Text>
                      ) : null}
                    </View>
                    <TouchableOpacity onPress={() => removeContact(contact.id)}>
                      <Ionicons name="trash-outline" size={20} color={colors.error} />
                    </TouchableOpacity>
                  </View>
                ))}

                {!showContactForm ? (
                  <TouchableOpacity 
                    style={styles.addContactButton}
                    onPress={() => setShowContactForm(true)}
                  >
                    <Ionicons name="person-add-outline" size={20} color={colors.primary} />
                    <Text style={styles.addContactText}>Ongeza Mawasiliano</Text>
                  </TouchableOpacity>
                ) : (
                  <View style={styles.contactForm}>
                    <TextInput
                      style={styles.contactInput}
                      placeholder="Jina *"
                      value={contactName}
                      onChangeText={setContactName}
                      placeholderTextColor={colors.textLight}
                    />
                    <TextInput
                      style={styles.contactInput}
                      placeholder="Simu"
                      value={contactPhone}
                      onChangeText={setContactPhone}
                      keyboardType="phone-pad"
                      placeholderTextColor={colors.textLight}
                    />
                    <TextInput
                      style={styles.contactInput}
                      placeholder="Eneo *"
                      value={contactArea}
                      onChangeText={setContactArea}
                      placeholderTextColor={colors.textLight}
                    />
                    <View style={styles.contactFormButtons}>
                      <TouchableOpacity 
                        style={[styles.contactButton, styles.cancelContact]}
                        onPress={() => {
                          setShowContactForm(false);
                          setContactName('');
                          setContactPhone('');
                          setContactArea('');
                        }}
                      >
                        <Text style={styles.cancelContactText}>Ghairi</Text>
                      </TouchableOpacity>
                      <TouchableOpacity 
                        style={[styles.contactButton, styles.saveContact]}
                        onPress={addContact}
                      >
                        <Text style={styles.saveContactText}>Ongeza</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                )}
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
                  onPress={handleSaveVisit}
                >
                  <Text style={styles.saveButtonText}>
                    {editingVisit ? 'Badilisha' : 'Hifadhi'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {/* Visits List */}
          <View style={styles.listContainer}>
            <Text style={styles.listTitle}>Ziara Zilizopita</Text>
            
            {filteredVisits.length === 0 ? (
              <Text style={styles.emptyText}>Hakuna ziara bado</Text>
            ) : (
              filteredVisits.map((visit) => (
                <View key={visit.id} style={styles.visitCard}>
                  <View style={styles.visitHeader}>
                    <View style={styles.visitTitleContainer}>
                      <Text style={styles.visitArea}>{visit.area}</Text>
                      {visit.houseNumber ? (
                        <Text style={styles.visitHouse}>Nyumba #{visit.houseNumber}</Text>
                      ) : null}
                    </View>
                    <Text style={styles.visitDate}>{visit.date}</Text>
                  </View>
                  
                  <View style={styles.visitStats}>
                    <View style={styles.visitStat}>
                      <Ionicons name="people-outline" size={16} color={colors.primary} />
                      <Text style={styles.visitStatText}>{visit.peopleCount} watu</Text>
                    </View>
                    {visit.contacts && visit.contacts.length > 0 && (
                      <View style={styles.visitStat}>
                        <Ionicons name="call-outline" size={16} color={colors.primary} />
                        <Text style={styles.visitStatText}>{visit.contacts.length} mawasiliano</Text>
                      </View>
                    )}
                  </View>

                  {visit.notes ? (
                    <Text style={styles.visitNotes}>{visit.notes}</Text>
                  ) : null}

                  {visit.contacts && visit.contacts.length > 0 && (
                    <View style={styles.visitContacts}>
                      <Text style={styles.visitContactsTitle}>Mawasiliano:</Text>
                      {visit.contacts.map((contact) => (
                        <Text key={contact.id} style={styles.visitContact}>
                          • {contact.name} - {contact.area}
                          {contact.phone ? ` (${contact.phone})` : ''}
                        </Text>
                      ))}
                    </View>
                  )}

                  {/* Action Buttons */}
                  <View style={styles.visitActions}>
                    <TouchableOpacity
                      style={[styles.actionButton, styles.copyButton]}
                      onPress={() => handleCopyVisit(visit)}
                    >
                      <Ionicons name="copy-outline" size={16} color="#fff" />
                      <Text style={styles.actionButtonText}>Nakili</Text>
                    </TouchableOpacity>
                    
                    <TouchableOpacity
                      style={[styles.actionButton, styles.editButton]}
                      onPress={() => handleEditVisit(visit)}
                    >
                      <Ionicons name="pencil-outline" size={16} color="#fff" />
                      <Text style={styles.actionButtonText}>Hariri</Text>
                    </TouchableOpacity>
                    
                    <TouchableOpacity
                      style={[styles.actionButton, styles.deleteButton]}
                      onPress={() => handleDeleteVisit(visit)}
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
    fontSize: 24,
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
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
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
  contactsSection: {
    marginBottom: 15,
  },
  contactsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 10,
  },
  contactCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.background,
    padding: 10,
    borderRadius: 8,
    marginBottom: 5,
  },
  contactInfo: {
    flex: 1,
  },
  contactName: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.text,
  },
  contactDetail: {
    fontSize: 12,
    color: colors.textLight,
  },
  addContactButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    borderWidth: 1,
    borderColor: colors.primary,
    borderStyle: 'dashed',
    borderRadius: 8,
    marginTop: 5,
  },
  addContactText: {
    color: colors.primary,
    marginLeft: 10,
  },
  contactForm: {
    backgroundColor: colors.background,
    padding: 10,
    borderRadius: 8,
    marginTop: 5,
  },
  contactInput: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    padding: 10,
    fontSize: 14,
    backgroundColor: colors.surface,
    color: colors.text,
    marginBottom: 10,
  },
  contactFormButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  contactButton: {
    flex: 1,
    padding: 10,
    borderRadius: 8,
    alignItems: 'center',
    marginHorizontal: 5,
  },
  cancelContact: {
    backgroundColor: colors.error,
  },
  cancelContactText: {
    color: '#fff',
    fontWeight: 'bold',
  },
  saveContact: {
    backgroundColor: colors.primary,
  },
  saveContactText: {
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
  visitCard: {
    backgroundColor: colors.background,
    padding: 15,
    borderRadius: 8,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  visitHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  visitTitleContainer: {
    flex: 1,
  },
  visitArea: {
    fontSize: 16,
    fontWeight: 'bold',
    color: colors.text,
  },
  visitHouse: {
    fontSize: 12,
    color: colors.textLight,
    marginTop: 2,
  },
  visitDate: {
    fontSize: 12,
    color: colors.textLight,
  },
  visitStats: {
    flexDirection: 'row',
    marginBottom: 10,
  },
  visitStat: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 15,
  },
  visitStatText: {
    marginLeft: 5,
    color: colors.text,
    fontSize: 14,
  },
  visitNotes: {
    fontSize: 14,
    color: colors.text,
    fontStyle: 'italic',
    marginBottom: 10,
    padding: 8,
    backgroundColor: colors.surface,
    borderRadius: 5,
  },
  visitContacts: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 10,
    marginBottom: 10,
  },
  visitContactsTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 5,
  },
  visitContact: {
    fontSize: 12,
    color: colors.textLight,
    marginBottom: 2,
  },
  visitActions: {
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