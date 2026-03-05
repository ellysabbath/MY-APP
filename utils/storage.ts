import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as Print from 'expo-print';

// ==================== TYPES (Matching Frontend) ====================

export interface User {
  id?: string;
  fullName: string;
  email: string;
  mobileNumber: string;
  address?: string;
  role?: string;
  profilePicture?: string;
  registeredAt: string;
}

export interface Sale {
  id: string;
  groupName: string;
  quantity: number;
  pricePerBook: number;
  total: number;
  date: string;
  workId?: string | null;
  customGroup?: boolean;
}

export interface Work {
  id: string;
  title: string;
  date: string;
}

export interface Contact {
  id: string;
  name: string;
  phone: string;
  area: string;
}

export interface Visit {
  id: string;
  area: string;
  houseNumber?: string;
  peopleCount: number;
  date: string;
  contacts?: Contact[];
  notes?: string;
}

export interface Prayer {
  id: string;
  name: string;
  request: string;
  date: string;
  status?: string;
}

export interface FreeBook {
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

export interface FollowUp {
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

const PASSWORD_KEY = '@user_password';

const KEYS = {
  USER: '@hiyo_user',
  LOGGED_IN: '@hiyo_logged_in',
  WORKS: '@hiyo_works',
  VISITS: '@hiyo_visits',
  SALES: '@hiyo_sales',
  PRAYERS: '@hiyo_prayers',
  FREE_BOOKS: '@hiyo_free_books',
  FOLLOW_UPS: '@hiyo_follow_ups',
};

// ==================== USER MANAGEMENT ====================

export const saveUser = async (userData: User): Promise<boolean> => {
  try {
    await AsyncStorage.setItem(KEYS.USER, JSON.stringify(userData));
    await AsyncStorage.setItem(KEYS.LOGGED_IN, 'true');
    return true;
  } catch (error) {
    console.log('Error saving user:', error);
    return false;
  }
};

export const getUser = async (): Promise<User | null> => {
  try {
    const user = await AsyncStorage.getItem(KEYS.USER);
    return user ? JSON.parse(user) : null;
  } catch (error) {
    return null;
  }
};

export const updateUser = async (updatedData: User): Promise<boolean> => {
  try {
    const existingUser = await getUser();
    if (!existingUser) return false;
    
    const updatedUser = {
      ...existingUser,
      ...updatedData,
      registeredAt: existingUser.registeredAt,
    };
    
    await AsyncStorage.setItem(KEYS.USER, JSON.stringify(updatedUser));
    return true;
  } catch (error) {
    console.log('Error updating user:', error);
    return false;
  }
};




export const savePassword = async (password: string): Promise<boolean> => {
  try {
    // In production, use proper encryption
    const hashedPassword = simpleHash(password);
    await AsyncStorage.setItem(PASSWORD_KEY, hashedPassword);
    return true;
  } catch (error) {
    console.log('Error saving password:', error);
    return false;
  }
};

export const verifyPassword = async (password: string): Promise<boolean> => {
  try {
    const storedPassword = await AsyncStorage.getItem(PASSWORD_KEY);
    if (!storedPassword) {
      // If no password stored, use default for first time
      return password === 'password123';
    }
    const hashedInput = simpleHash(password);
    return storedPassword === hashedInput;
  } catch (error) {
    console.log('Error verifying password:', error);
    return false;
  }
};

export const changePassword = async (currentPassword: string, newPassword: string): Promise<boolean> => {
  try {
    const isValid = await verifyPassword(currentPassword);
    if (!isValid) {
      return false;
    }
    return await savePassword(newPassword);
  } catch (error) {
    console.log('Error changing password:', error);
    return false;
  }
};





export const isLoggedIn = async (): Promise<boolean> => {
  try {
    const loggedIn = await AsyncStorage.getItem(KEYS.LOGGED_IN);
    return loggedIn === 'true';
  } catch (error) {
    return false;
  }
};

export const logout = async (): Promise<boolean> => {
  try {
    await AsyncStorage.setItem(KEYS.LOGGED_IN, 'false');
    return true;
  } catch (error) {
    return false;
  }
};

// ==================== WORK DATA ====================

export const saveWork = async (workData: Work): Promise<boolean> => {
  try {
    const existing = await getWorks();
    const updated = [workData, ...existing];
    await AsyncStorage.setItem(KEYS.WORKS, JSON.stringify(updated));
    return true;
  } catch (error) {
    return false;
  }
};

export const getWorks = async (): Promise<Work[]> => {
  try {
    const data = await AsyncStorage.getItem(KEYS.WORKS);
    return data ? JSON.parse(data) : [];
  } catch (error) {
    return [];
  }
};

export const updateWork = async (updatedWork: Work): Promise<boolean> => {
  try {
    const works = await getWorks();
    const index = works.findIndex((work: Work) => work.id === updatedWork.id);
    if (index !== -1) {
      works[index] = updatedWork;
      await AsyncStorage.setItem(KEYS.WORKS, JSON.stringify(works));
      return true;
    }
    return false;
  } catch (error) {
    console.log('Error updating work:', error);
    return false;
  }
};

export const deleteWork = async (workId: string): Promise<boolean> => {
  try {
    const works = await getWorks();
    const updated = works.filter((work: Work) => work.id !== workId);
    await AsyncStorage.setItem(KEYS.WORKS, JSON.stringify(updated));
    return true;
  } catch (error) {
    return false;
  }
};

// ==================== VISITS ====================

export const saveVisit = async (visitData: Visit): Promise<boolean> => {
  try {
    const existing = await getVisits();
    const updated = [visitData, ...existing];
    await AsyncStorage.setItem(KEYS.VISITS, JSON.stringify(updated));
    return true;
  } catch (error) {
    console.log('Error saving visit:', error);
    return false;
  }
};

export const getVisits = async (): Promise<Visit[]> => {
  try {
    const data = await AsyncStorage.getItem(KEYS.VISITS);
    return data ? JSON.parse(data) : [];
  } catch (error) {
    return [];
  }
};

export const updateVisit = async (updatedVisit: Visit): Promise<boolean> => {
  try {
    const visits = await getVisits();
    const index = visits.findIndex((visit: Visit) => visit.id === updatedVisit.id);
    
    if (index !== -1) {
      visits[index] = updatedVisit;
      await AsyncStorage.setItem(KEYS.VISITS, JSON.stringify(visits));
      return true;
    }
    return false;
  } catch (error) {
    console.log('Error updating visit:', error);
    return false;
  }
};

export const deleteVisit = async (visitId: string): Promise<boolean> => {
  try {
    const visits = await getVisits();
    const updated = visits.filter((visit: Visit) => visit.id !== visitId);
    await AsyncStorage.setItem(KEYS.VISITS, JSON.stringify(updated));
    return true;
  } catch (error) {
    console.log('Error deleting visit:', error);
    return false;
  }
};

// ==================== SALES ====================

export const saveSale = async (saleData: Sale): Promise<boolean> => {
  try {
    const existing = await getSales();
    const updated = [saleData, ...existing];
    await AsyncStorage.setItem(KEYS.SALES, JSON.stringify(updated));
    return true;
  } catch (error) {
    console.log('Error saving sale:', error);
    return false;
  }
};

export const getSales = async (): Promise<Sale[]> => {
  try {
    const data = await AsyncStorage.getItem(KEYS.SALES);
    return data ? JSON.parse(data) : [];
  } catch (error) {
    return [];
  }
};



const simpleHash = (str: string): string => {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return hash.toString(16);
};

export const updateSale = async (updatedSale: Sale): Promise<boolean> => {
  try {
    const sales = await getSales();
    const index = sales.findIndex((sale: Sale) => sale.id === updatedSale.id);
    
    if (index !== -1) {
      sales[index] = updatedSale;
      await AsyncStorage.setItem(KEYS.SALES, JSON.stringify(sales));
      return true;
    }
    return false;
  } catch (error) {
    console.log('Error updating sale:', error);
    return false;
  }
};

export const deleteSale = async (saleId: string): Promise<boolean> => {
  try {
    const sales = await getSales();
    const updated = sales.filter((sale: Sale) => sale.id !== saleId);
    await AsyncStorage.setItem(KEYS.SALES, JSON.stringify(updated));
    return true;
  } catch (error) {
    console.log('Error deleting sale:', error);
    return false;
  }
};

// ==================== PRAYERS ====================

export const savePrayer = async (prayerData: Prayer): Promise<boolean> => {
  try {
    const existing = await getPrayers();
    const updated = [prayerData, ...existing];
    await AsyncStorage.setItem(KEYS.PRAYERS, JSON.stringify(updated));
    return true;
  } catch (error) {
    return false;
  }
};

export const getPrayers = async (): Promise<Prayer[]> => {
  try {
    const data = await AsyncStorage.getItem(KEYS.PRAYERS);
    return data ? JSON.parse(data) : [];
  } catch (error) {
    return [];
  }
};

export const updatePrayer = async (updatedPrayer: Prayer): Promise<boolean> => {
  try {
    const prayers = await getPrayers();
    const index = prayers.findIndex((prayer: Prayer) => prayer.id === updatedPrayer.id);
    if (index !== -1) {
      prayers[index] = updatedPrayer;
      await AsyncStorage.setItem(KEYS.PRAYERS, JSON.stringify(prayers));
      return true;
    }
    return false;
  } catch (error) {
    console.log('Error updating prayer:', error);
    return false;
  }
};

export const deletePrayer = async (prayerId: string): Promise<boolean> => {
  try {
    const prayers = await getPrayers();
    const updated = prayers.filter((prayer: Prayer) => prayer.id !== prayerId);
    await AsyncStorage.setItem(KEYS.PRAYERS, JSON.stringify(updated));
    return true;
  } catch (error) {
    return false;
  }
};

// ==================== FREE BOOKS ====================

export const saveFreeBook = async (bookData: FreeBook): Promise<boolean> => {
  try {
    const existing = await getFreeBooks();
    const updated = [bookData, ...existing];
    await AsyncStorage.setItem(KEYS.FREE_BOOKS, JSON.stringify(updated));
    return true;
  } catch (error) {
    return false;
  }
};

export const getFreeBooks = async (): Promise<FreeBook[]> => {
  try {
    const data = await AsyncStorage.getItem(KEYS.FREE_BOOKS);
    return data ? JSON.parse(data) : [];
  } catch (error) {
    return [];
  }
};

export const updateFreeBook = async (updatedBook: FreeBook): Promise<boolean> => {
  try {
    const books = await getFreeBooks();
    const index = books.findIndex((book: FreeBook) => book.id === updatedBook.id);
    if (index !== -1) {
      books[index] = updatedBook;
      await AsyncStorage.setItem(KEYS.FREE_BOOKS, JSON.stringify(books));
      return true;
    }
    return false;
  } catch (error) {
    console.log('Error updating free book:', error);
    return false;
  }
};

export const deleteFreeBook = async (bookId: string): Promise<boolean> => {
  try {
    const books = await getFreeBooks();
    const updated = books.filter((book: FreeBook) => book.id !== bookId);
    await AsyncStorage.setItem(KEYS.FREE_BOOKS, JSON.stringify(updated));
    return true;
  } catch (error) {
    return false;
  }
};

// ==================== FOLLOW UPS ====================

export const saveFollowUp = async (followUpData: FollowUp): Promise<boolean> => {
  try {
    const existing = await getFollowUps();
    const updated = [followUpData, ...existing];
    await AsyncStorage.setItem(KEYS.FOLLOW_UPS, JSON.stringify(updated));
    return true;
  } catch (error) {
    return false;
  }
};

export const getFollowUps = async (): Promise<FollowUp[]> => {
  try {
    const data = await AsyncStorage.getItem(KEYS.FOLLOW_UPS);
    return data ? JSON.parse(data) : [];
  } catch (error) {
    return [];
  }
};

export const updateFollowUp = async (updatedFollowUp: FollowUp): Promise<boolean> => {
  try {
    const followUps = await getFollowUps();
    const index = followUps.findIndex((followUp: FollowUp) => followUp.id === updatedFollowUp.id);
    if (index !== -1) {
      followUps[index] = updatedFollowUp;
      await AsyncStorage.setItem(KEYS.FOLLOW_UPS, JSON.stringify(followUps));
      return true;
    }
    return false;
  } catch (error) {
    console.log('Error updating follow up:', error);
    return false;
  }
};

export const deleteFollowUp = async (followUpId: string): Promise<boolean> => {
  try {
    const followUps = await getFollowUps();
    const updated = followUps.filter((followUp: FollowUp) => followUp.id !== followUpId);
    await AsyncStorage.setItem(KEYS.FOLLOW_UPS, JSON.stringify(updated));
    return true;
  } catch (error) {
    return false;
  }
};

// ==================== DATA CLEARING FUNCTIONS ====================

export const clearAllWorks = async (): Promise<boolean> => {
  try {
    await AsyncStorage.removeItem(KEYS.WORKS);
    return true;
  } catch (error) {
    return false;
  }
};

export const clearAllVisits = async (): Promise<boolean> => {
  try {
    await AsyncStorage.removeItem(KEYS.VISITS);
    return true;
  } catch (error) {
    return false;
  }
};

export const clearAllSales = async (): Promise<boolean> => {
  try {
    await AsyncStorage.removeItem(KEYS.SALES);
    return true;
  } catch (error) {
    return false;
  }
};

export const clearAllPrayers = async (): Promise<boolean> => {
  try {
    await AsyncStorage.removeItem(KEYS.PRAYERS);
    return true;
  } catch (error) {
    return false;
  }
};

export const clearAllFreeBooks = async (): Promise<boolean> => {
  try {
    await AsyncStorage.removeItem(KEYS.FREE_BOOKS);
    return true;
  } catch (error) {
    return false;
  }
};

export const clearAllFollowUps = async (): Promise<boolean> => {
  try {
    await AsyncStorage.removeItem(KEYS.FOLLOW_UPS);
    return true;
  } catch (error) {
    return false;
  }
};

// ==================== GET ALL DATA ====================

export const getAllData = async (): Promise<any> => {
  try {
    const [works, visits, sales, prayers, freeBooks, followUps] = await Promise.all([
      getWorks(),
      getVisits(),
      getSales(),
      getPrayers(),
      getFreeBooks(),
      getFollowUps(),
    ]);

    return {
      works,
      visits,
      sales,
      prayers,
      freeBooks,
      followUps,
    };
  } catch (error) {
    console.log('Error getting all data:', error);
    return null;
  }
};

// ==================== EXPORT TO PDF (WITH PERIOD SUPPORT) ====================

export const exportToPDF = async (data: any, user: User | null): Promise<string> => {
  try {
    // Extract period information
    const period = data.period || 'all';
    const periodText = data.periodText || 'Tangu Mwanzo';
    
    // Extract all data
    const sales = data.sales || [];
    const visits = data.visits || [];
    const prayers = data.prayers || [];
    const freeBooks = data.freeBooks || [];
    const followUps = data.followUps || [];
    const works = data.works || [];

    // Calculate totals
    const totalSales = sales.reduce((sum: number, sale: Sale) => sum + (sale.total || 0), 0);
    const totalSalesCount = sales.length;
    
    const totalVisits = visits.length;
    const totalPeople = visits.reduce((sum: number, visit: Visit) => sum + (visit.peopleCount || 0), 0);
    const totalContacts = visits.reduce((sum: number, visit: Visit) => sum + (visit.contacts?.length || 0), 0);
    
    const totalPrayers = prayers.length;
    const answeredPrayers = prayers.filter((p: Prayer) => p.status === 'Amejibiwa').length;
    
    const totalFreeBooks = freeBooks.reduce((sum: number, book: FreeBook) => sum + (book.quantity || 0), 0);
    const distributedBooks = freeBooks.filter((b: FreeBook) => b.distributed).reduce((sum: number, book: FreeBook) => sum + (book.quantity || 0), 0);
    
    const activeFollowUps = followUps.filter((f: FollowUp) => !f.returned).length;
    const returnedFollowUps = followUps.filter((f: FollowUp) => f.returned).length;
    
    const totalWorks = works.length;

    // Generate HTML with ALL data combined
    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <style>
            body { 
              font-family: 'Helvetica', 'Arial', sans-serif; 
              padding: 20px; 
              background-color: #f5f5f5;
              margin: 0;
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
              border-bottom: 2px solid #2E7D32;
              padding-bottom: 10px;
            }
            h2 {
              color: #1B5E20;
              border-bottom: 2px solid #2E7D32;
              padding-bottom: 8px;
              margin-top: 30px;
              font-size: 22px;
              background-color: #E8F5E9;
              padding: 10px;
              border-radius: 5px;
            }
            h3 {
              color: #2E7D32;
              margin-top: 20px;
              font-size: 18px;
            }
            .header { 
              text-align: center; 
              margin-bottom: 30px;
              background-color: #E8F5E9;
              padding: 20px;
              border-radius: 8px;
            }
            .header p {
              margin: 5px 0;
              color: #1B5E20;
              font-size: 14px;
            }
            .period-badge {
              background-color: #2E7D32;
              color: white;
              padding: 5px 15px;
              border-radius: 20px;
              display: inline-block;
              margin-top: 10px;
              font-size: 14px;
            }
            .summary-grid {
              display: grid;
              grid-template-columns: repeat(3, 1fr);
              gap: 15px;
              margin: 20px 0;
            }
            .summary-card {
              background-color: #E8F5E9;
              padding: 15px;
              border-radius: 8px;
              text-align: center;
              box-shadow: 0 2px 4px rgba(0,0,0,0.1);
            }
            .summary-card h3 {
              margin: 0;
              color: #2E7D32;
              font-size: 14px;
            }
            .summary-card .number {
              font-size: 24px;
              font-weight: bold;
              color: #1B5E20;
              margin-top: 5px;
            }
            .summary-card .small {
              font-size: 12px;
              color: #666;
              margin-top: 5px;
            }
            table { 
              width: 100%; 
              border-collapse: collapse; 
              margin: 15px 0;
              font-size: 13px;
            }
            th { 
              background-color: #2E7D32; 
              color: white; 
              padding: 10px; 
              text-align: left;
              font-weight: 600;
            }
            td { 
              border: 1px solid #C8E6C9; 
              padding: 8px; 
            }
            tr:nth-child(even) {
              background-color: #F1F8E9;
            }
            .footer {
              text-align: center;
              margin-top: 40px;
              padding-top: 20px;
              border-top: 2px solid #C8E6C9;
              color: #666;
              font-size: 12px;
            }
            .amount {
              font-weight: bold;
              color: #2E7D32;
            }
            .status-badge {
              padding: 3px 8px;
              border-radius: 12px;
              font-size: 11px;
              font-weight: bold;
              display: inline-block;
            }
            .status-active {
              background-color: #2196F3;
              color: white;
            }
            .status-returned {
              background-color: #F44336;
              color: white;
            }
            .status-answered {
              background-color: #4CAF50;
              color: white;
            }
            .status-pending {
              background-color: #FF9800;
              color: white;
            }
            .status-distributed {
              background-color: #4CAF50;
              color: white;
            }
            .status-undistributed {
              background-color: #FF9800;
              color: white;
            }
            .section-stats {
              display: flex;
              justify-content: space-around;
              background-color: #F1F8E9;
              padding: 10px;
              border-radius: 5px;
              margin: 10px 0;
            }
            .stat-item {
              text-align: center;
            }
            .stat-label {
              font-size: 11px;
              color: #666;
            }
            .stat-value {
              font-size: 16px;
              font-weight: bold;
              color: #2E7D32;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <!-- Header -->
            <div class="header">
              <h1>📊 HIYO APP - RIPOTI KAMILI YA SHUGHULI</h1>
              <p>Imetolewa: ${new Date().toLocaleDateString('sw-TZ', { 
                weekday: 'long', 
                year: 'numeric', 
                month: 'long', 
                day: 'numeric' 
              })}</p>
              <p>Mtumiaji: ${user?.fullName || 'Hakuna'}</p>
              <p>Barua pepe: ${user?.email || 'Hakuna'}</p>
              <p>Simu: ${user?.mobileNumber || 'Hakuna'}</p>
              <div class="period-badge">Kipindi: ${periodText}</div>
            </div>

            <!-- Executive Summary -->
            <h2>📈 MUHTASARI WA JUMLA</h2>
            <div class="summary-grid">
              <div class="summary-card">
                <h3>Mauzo</h3>
                <div class="number">TSh ${totalSales.toLocaleString()}</div>
                <div class="small">Miamala: ${totalSalesCount}</div>
              </div>
              <div class="summary-card">
                <h3>Ziara</h3>
                <div class="number">${totalVisits}</div>
                <div class="small">Watu: ${totalPeople}</div>
              </div>
              <div class="summary-card">
                <h3>Maombi</h3>
                <div class="number">${totalPrayers}</div>
                <div class="small">Yamejibiwa: ${answeredPrayers}</div>
              </div>
              <div class="summary-card">
                <h3>Vitabu Bure</h3>
                <div class="number">${totalFreeBooks}</div>
                <div class="small">Vimetolewa: ${distributedBooks}</div>
              </div>
              <div class="summary-card">
                <h3>Wafuatiliaji</h3>
                <div class="number">${followUps.length}</div>
                <div class="small">Wanaofuatiliwa: ${activeFollowUps}</div>
              </div>
              <div class="summary-card">
                <h3>Kazi</h3>
                <div class="number">${totalWorks}</div>
              </div>
            </div>

            <!-- SALES SECTION -->
            ${sales.length > 0 ? `
            <h2>💰 MAUZO</h2>
            <div class="section-stats">
              <div class="stat-item">
                <div class="stat-value">${totalSalesCount}</div>
                <div class="stat-label">Jumla ya Miamala</div>
              </div>
              <div class="stat-item">
                <div class="stat-value">TSh ${totalSales.toLocaleString()}</div>
                <div class="stat-label">Thamani ya Jumla</div>
              </div>
              <div class="stat-item">
                <div class="stat-value">TSh ${(totalSales / (totalSalesCount || 1)).toFixed(0)}</div>
                <div class="stat-label">Wastani kwa Muamala</div>
              </div>
            </div>
            <table>
              <thead>
                <tr>
                  <th>Kikundi</th>
                  <th>Idadi</th>
                  <th>Bei (TSh)</th>
                  <th>Jumla (TSh)</th>
                  <th>Tarehe</th>
                </tr>
              </thead>
              <tbody>
                ${sales.map((sale: Sale) => `
                  <tr>
                    <td>${sale.groupName || 'Hakuna'}</td>
                    <td>${sale.quantity || 0}</td>
                    <td>${(sale.pricePerBook || 0).toLocaleString()}</td>
                    <td class="amount">${(sale.total || 0).toLocaleString()}</td>
                    <td>${sale.date || 'Hakuna'}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
            ` : '<p style="margin: 20px 0; color: #666;">Hakuna data ya mauzo katika kipindi hiki</p>'}

            <!-- VISITS SECTION -->
            ${visits.length > 0 ? `
            <h2>📍 ZIARA</h2>
            <div class="section-stats">
              <div class="stat-item">
                <div class="stat-value">${totalVisits}</div>
                <div class="stat-label">Jumla ya Nyumba</div>
              </div>
              <div class="stat-item">
                <div class="stat-value">${totalPeople}</div>
                <div class="stat-label">Jumla ya Watu</div>
              </div>
              <div class="stat-item">
                <div class="stat-value">${totalContacts}</div>
                <div class="stat-label">Mawasiliano</div>
              </div>
            </div>
            <table>
              <thead>
                <tr>
                  <th>Eneo</th>
                  <th>Nyumba #</th>
                  <th>Watu</th>
                  <th>Mawasiliano</th>
                  <th>Maelezo</th>
                  <th>Tarehe</th>
                </tr>
              </thead>
              <tbody>
                ${visits.map((visit: Visit) => `
                  <tr>
                    <td>${visit.area || 'Hakuna'}</td>
                    <td>${visit.houseNumber || '-'}</td>
                    <td>${visit.peopleCount || 0}</td>
                    <td>${visit.contacts?.length || 0}</td>
                    <td>${visit.notes?.substring(0, 30) || '-'}</td>
                    <td>${visit.date || 'Hakuna'}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>

            <!-- CONTACTS FROM VISITS -->
            ${visits.filter((v: Visit) => v.contacts && v.contacts.length > 0).length > 0 ? `
            <h3>📞 Mawasiliano Yote</h3>
            <table>
              <thead>
                <tr>
                  <th>Jina</th>
                  <th>Simu</th>
                  <th>Eneo</th>
                  <th>Tarehe ya Ziara</th>
                </tr>
              </thead>
              <tbody>
                ${visits.flatMap((visit: Visit) => 
                  (visit.contacts || []).map((contact: Contact) => `
                    <tr>
                      <td>${contact.name || 'Hakuna'}</td>
                      <td>${contact.phone || '-'}</td>
                      <td>${contact.area || visit.area}</td>
                      <td>${visit.date || 'Hakuna'}</td>
                    </tr>
                  `)
                ).join('')}
              </tbody>
            </table>
            ` : ''}
            ` : '<p style="margin: 20px 0; color: #666;">Hakuna data ya ziara katika kipindi hiki</p>'}

            <!-- PRAYERS SECTION -->
            ${prayers.length > 0 ? `
            <h2>🙏 MAOMBI</h2>
            <div class="section-stats">
              <div class="stat-item">
                <div class="stat-value">${totalPrayers}</div>
                <div class="stat-label">Jumla ya Maombi</div>
              </div>
              <div class="stat-item">
                <div class="stat-value">${answeredPrayers}</div>
                <div class="stat-label">Yamejibiwa</div>
              </div>
              <div class="stat-item">
                <div class="stat-value">${totalPrayers - answeredPrayers}</div>
                <div class="stat-label">Yanasubiri</div>
              </div>
            </div>
            <table>
              <thead>
                <tr>
                  <th>Jina</th>
                  <th>Ombi</th>
                  <th>Hali</th>
                  <th>Tarehe</th>
                </tr>
              </thead>
              <tbody>
                ${prayers.map((prayer: Prayer) => `
                  <tr>
                    <td>${prayer.name || 'Hakuna'}</td>
                    <td>${prayer.request?.substring(0, 50) || 'Hakuna'}</td>
                    <td>
                      <span class="status-badge ${prayer.status === 'Amejibiwa' ? 'status-answered' : 'status-pending'}">
                        ${prayer.status || 'Hajajibiwa'}
                      </span>
                    </td>
                    <td>${prayer.date || 'Hakuna'}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
            ` : '<p style="margin: 20px 0; color: #666;">Hakuna data ya maombi katika kipindi hiki</p>'}

            <!-- FREE BOOKS SECTION -->
            ${freeBooks.length > 0 ? `
            <h2>📚 VITABU BURE</h2>
            <div class="section-stats">
              <div class="stat-item">
                <div class="stat-value">${totalFreeBooks}</div>
                <div class="stat-label">Jumla ya Vitabu</div>
              </div>
              <div class="stat-item">
                <div class="stat-value">${distributedBooks}</div>
                <div class="stat-label">Vimetolewa</div>
              </div>
              <div class="stat-item">
                <div class="stat-value">${totalFreeBooks - distributedBooks}</div>
                <div class="stat-label">Zimebaki</div>
              </div>
            </div>
            <table>
              <thead>
                <tr>
                  <th>Kitabu</th>
                  <th>Idadi</th>
                  <th>Mpokeaji</th>
                  <th>Eneo</th>
                  <th>Mwitikio</th>
                  <th>Hali</th>
                  <th>Tarehe</th>
                </tr>
              </thead>
              <tbody>
                ${freeBooks.map((book: FreeBook) => `
                  <tr>
                    <td>${book.bookName || 'Hakuna'}</td>
                    <td>${book.quantity || 0}</td>
                    <td>${book.recipientName || '-'}</td>
                    <td>${book.recipientArea || '-'}</td>
                    <td>${book.response || '-'}</td>
                    <td>
                      <span class="status-badge ${book.distributed ? 'status-distributed' : 'status-undistributed'}">
                        ${book.distributed ? 'Imetolewa' : 'Haijatolewa'}
                      </span>
                    </td>
                    <td>${book.date || 'Hakuna'}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
            ` : '<p style="margin: 20px 0; color: #666;">Hakuna data ya vitabu bure katika kipindi hiki</p>'}

            <!-- FOLLOW UPS SECTION -->
            ${followUps.length > 0 ? `
            <h2>👥 WAFUATILIAJI</h2>
            <div class="section-stats">
              <div class="stat-item">
                <div class="stat-value">${followUps.length}</div>
                <div class="stat-label">Jumla</div>
              </div>
              <div class="stat-item">
                <div class="stat-value">${activeFollowUps}</div>
                <div class="stat-label">Wanaofuatiliwa</div>
              </div>
              <div class="stat-item">
                <div class="stat-value">${returnedFollowUps}</div>
                <div class="stat-label">Waliorudi Nyuma</div>
              </div>
            </div>
            <table>
              <thead>
                <tr>
                  <th>Jina</th>
                  <th>Simu</th>
                  <th>Eneo</th>
                  <th>Mwitikio</th>
                  <th>Maendeleo</th>
                  <th>Hali</th>
                  <th>Mawasiliano ya Mwisho</th>
                </tr>
              </thead>
              <tbody>
                ${followUps.map((f: FollowUp) => `
                  <tr>
                    <td>${f.name || 'Hakuna'}</td>
                    <td>${f.phone || '-'}</td>
                    <td>${f.area || 'Hakuna'}</td>
                    <td>${f.response || 'Hakuna'}</td>
                    <td>${f.progress || 'Hakuna'}</td>
                    <td>
                      <span class="status-badge ${f.returned ? 'status-returned' : 'status-active'}">
                        ${f.returned ? 'Amerudi Nyuma' : 'Anafuatiliwa'}
                      </span>
                    </td>
                    <td>${f.lastContact || 'Hakuna'}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
            ` : '<p style="margin: 20px 0; color: #666;">Hakuna data ya wafuatiliaji katika kipindi hiki</p>'}

            <!-- WORKS SECTION -->
            ${works.length > 0 ? `
            <h2>🔧 KAZI</h2>
            <table>
              <thead>
                <tr>
                  <th>Jina la Kazi</th>
                  <th>Tarehe</th>
                </tr>
              </thead>
              <tbody>
                ${works.map((work: Work) => `
                  <tr>
                    <td>${work.title || 'Hakuna'}</td>
                    <td>${work.date || 'Hakuna'}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
            ` : '<p style="margin: 20px 0; color: #666;">Hakuna data ya kazi katika kipindi hiki</p>'}

            <!-- Footer -->
            <div class="footer">
              <p>© ${new Date().getFullYear()} HIYO APP - Ripoti Kamili ya Shughuli Zote</p>
              <p>Ripoti hii ina jumla ya: 
                ${sales.length} mauzo, 
                ${visits.length} ziara, 
                ${prayers.length} maombi, 
                ${freeBooks.length} vitabu, 
                ${followUps.length} wafuatiliaji, 
                ${works.length} kazi
              </p>
              <p>Kipindi: ${periodText}</p>
            </div>
          </div>
        </body>
      </html>
    `;

    // Generate PDF
    const { uri } = await Print.printToFileAsync({ 
      html,
      base64: false 
    });
    
    console.log('PDF generated at:', uri);
    
    // Get document directory
    const documentDir = FileSystem.documentDirectory;
    
    if (!documentDir) {
      return uri; // Return temp file if no document directory
    }
    
    // Create reports directory
    const reportsDir = documentDir + 'HiyoReports/';
    
    try {
      const dirInfo = await FileSystem.getInfoAsync(reportsDir);
      if (!dirInfo.exists) {
        await FileSystem.makeDirectoryAsync(reportsDir, { intermediates: true });
      }
      
      // Create filename with period and timestamp
      const dateStr = new Date().toISOString().split('T')[0];
      const periodStr = period !== 'all' ? period : 'Kamili';
      const fileName = `Ripoti_${periodStr}_${dateStr}.pdf`;
      const destinationUri = reportsDir + fileName;
      
      // Move file to permanent location
      await FileSystem.moveAsync({
        from: uri,
        to: destinationUri
      });
      
      console.log('PDF saved to:', destinationUri);
      return destinationUri;
    } catch (error) {
      console.log('Error saving to reports directory, using temp file:', error);
      return uri;
    }
  } catch (error) {
    console.error('PDF Export Error:', error);
    throw error;
  }
};

// ==================== CLEAR ALL DATA ====================

export const clearAllData = async (): Promise<boolean> => {
  try {
    await AsyncStorage.multiRemove([
      KEYS.USER,
      KEYS.LOGGED_IN,
      KEYS.WORKS,
      KEYS.VISITS,
      KEYS.SALES,
      KEYS.PRAYERS,
      KEYS.FREE_BOOKS,
      KEYS.FOLLOW_UPS,
    ]);
    return true;
  } catch (error) {
    console.log('Error clearing all data:', error);
    return false;
  }
};