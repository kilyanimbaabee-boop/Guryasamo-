export type UserRole = 'ADMIN' | 'USER' | 'AGENT';

export interface AuthUser {
  id: number;
  username: string;
  role: UserRole;
  fullName: string;
  email: string;
  phone: string;
  whatsapp: string;
  city: string;
  avatarUrl: string;
  isActive: boolean;
  mustChangePassword: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface Property {
  id: number;
  propertyCode: string;
  title: string;
  description: string;
  category: string;
  listingType: 'Sale' | 'Rent';
  price: number;
  currency: string;
  city: string;
  district: string;
  address: string;
  areaSqm: number;
  bedrooms: number;
  bathrooms: number;
  facilities: string[];
  images: string[];
  ownerName: string;
  ownerPhone: string;
  agentId: number | null;
  agentName: string | null;
  agentPhone: string | null;
  agentWhatsapp: string | null;
  agentEmail: string | null;
  agentPhoto: string | null;
  submittedByUserId: number | null;
  status: 'Available' | 'Rented' | 'Sold' | 'Pending Approval' | 'Rejected';
  featured: boolean;
  listingDate: string;
  createdAt: string;
}

export interface CategoryItem {
  id: number;
  name: string;
  somaliName: string;
  description: string;
  isActive?: boolean;
  availableCount?: number;
}

export interface LocationItem {
  id: number;
  city: string;
  somaliName: string;
  region: string;
  districts: string[];
  isActive?: boolean;
  availableCount?: number;
}

export interface AgentItem {
  id: number;
  name: string;
  title: string;
  city: string;
  phone: string;
  whatsapp: string;
  email: string;
  bio: string;
  photoUrl: string;
  languages: string;
  verified: boolean;
  isActive?: boolean;
}

export interface CustomerItem {
  id: number;
  name: string;
  phone: string;
  whatsapp: string;
  email: string;
  city: string;
  interestType: 'Buy' | 'Rent' | 'Sell' | 'Invest';
  budgetUsd: number;
  notes: string;
  status: 'Active' | 'Closed' | 'Lead';
  createdAt: string;
}

export interface InquiryItem {
  id: number;
  propertyId: number | null;
  propertyTitle: string;
  propertyCity: string;
  propertyCode: string;
  senderName: string;
  senderPhone: string;
  senderEmail: string;
  message: string;
  status: 'New' | 'Contacted' | 'Closed';
  createdAt: string;
}

export interface BrandingSettings {
  systemName: string;
  tagline: string;
  logoUrl: string;
  faviconUrl: string;
  primaryColor: string;
  secondaryColor: string;
  backgroundColor: string;
  footerText: string;
}

export interface HeroImageItem {
  id: string;
  url: string;
  caption: string;
  order: number;
}

export interface HomepageSettings {
  headline: string;
  subtitle: string;
  buttonText: string;
  buttonDestination: string;
  heroImages: HeroImageItem[];
}

export interface GeneralSettings {
  currency: string;
  defaultLanguage: 'so' | 'en';
  contactPhone: string;
  whatsappNumber: string;
  email: string;
  officeAddress: string;
  facebookUrl: string;
  instagramUrl: string;
  xUrl: string;
}

export interface AdminStats {
  totalProperties: number;
  forSaleCount: number;
  forRentCount: number;
  pendingCount: number;
  approvedCount: number;
  rejectedCount: number;
  rentedCount: number;
  soldCount: number;
  totalUsers: number;
  totalAdmins: number;
  totalAgents: number;
  totalCustomers: number;
  totalInquiries: number;
  newInquiriesCount: number;
  byCity: Array<{
    city: string;
    total: number;
    available: number;
    sale: number;
    rent: number;
  }>;
  byCategory: Array<{
    category: string;
    count: number;
  }>;
}
