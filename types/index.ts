export interface User {
  id: string;
  fullName: string;
  email: string;
  mobileNumber: string;
  address?: string;
  role?: string;
  profilePicture?: string;
  registeredAt: string;
}

export interface BookGroup {
  id: string;
  name: string;
  price: number;
  count: number;
}

export interface Sale {
  id: string;
  groupName: string;
  quantity: number;
  pricePerBook: number;
  total: number;
  date: string;
}

export interface Visit {
  id: string;
  area: string;
  houseNumber?: string;
  peopleCount: number;
  date: string;
  contacts?: Contact[];
}

export interface Contact {
  id: string;
  name: string;
  phone?: string;
  area: string;
}

export interface Prayer {
  id: string;
  type: string;
  personName: string;
  area: string;
  date: string;
}

export interface FreeBook {
  id: string;
  bookName: string;
  quantity: number;
  recipientName?: string;
  recipientArea?: string;
  date: string;
}

export interface FollowUp {
  id: string;
  name: string;
  phone?: string;
  area: string;
  response: string;
  progress: string;
  lastContact: string;
  returned: boolean;
}

export interface WorkData {
  id: string;
  title: string;
  year: number;
  month: number;
  date: string;
  workHours: number;
  totalBooks: number;
  bookGroups: BookGroup[];
  sales: Sale[];
  visits: Visit[];
  prayers: Prayer[];
  freeBooks: FreeBook[];
  followUps: FollowUp[];
}