
export enum MessageRole {
  USER = 'user',
  MODEL = 'model',
  SYSTEM = 'system'
}

export type UserRole = 'trial' | 'client' | 'admin';

export interface UserSession {
  role: UserRole;
  limit: number;
  label: string;
}

export interface SearchConfig {
  websiteStatus: 'any' | 'verified' | 'none';
  phoneStatus: 'any' | 'verified' | 'none';
  emailStatus: 'any' | 'verified' | 'none';
  socialStatus: 'any' | 'has_socials' | 'none';
  reviewCount: number; // 0, 10, 50, 100
  priceRange: 'any' | 'low' | 'high';
  minRating: number; // 0 for any, 3.0, 4.0, 4.5
  stream: 'general' | 'sales' | 'agency' | 'market';
  openNow?: boolean;
  radiusKm?: number;
}

export type LeadStatus = 'new' | 'contacted' | 'qualified' | 'closed';
export type ThemeColor = 'indigo' | 'emerald' | 'rose' | 'amber' | 'cyan';

export interface ScrapedLocation {
  id: string;
  name: string;
  rating?: string;
  reviewCount?: string;
  price?: string;
  address?: string;
  phone?: string;
  website?: string;
  email?: string;
  emailVerified?: boolean;
  socials?: string;
  socialsMap?: {
    instagram?: string;
    facebook?: string;
    linkedin?: string;
    twitter?: string;
  };
  category?: string;
  mapUrl?: string;
  opportunity?: 'no_website' | 'low_reviews' | 'high_rating' | 'standard';
  opportunityLabel?: string;
  // CRM Fields
  status: LeadStatus;
  isFavorite: boolean;
  notes: string;
  leadScore: number;
  createdAt: number;
}

export interface GroundingChunk {
  maps?: {
    uri: string;
    title: string;
  };
  web?: {
    uri: string;
    title: string;
  };
}

export interface ChatMessage {
  id: string;
  role: MessageRole;
  text: string;
  timestamp: number;
  grounding?: GroundingChunk[];
  scrapedData?: ScrapedLocation[];
  discoveryData?: {
    states: string[];
    cities: string[];
  };
}

export interface AppState {
  messages: ChatMessage[];
  isTyping: boolean;
  location: {
    latitude: number;
    longitude: number;
  } | null;
  activeMapQuery: string;
}
