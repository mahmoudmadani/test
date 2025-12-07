

import { Timestamp } from "firebase/firestore";

// New hierarchical structure for property types
export const propertyCategories: Record<string, string[]> = {
  'Residential': ['Apartment', 'House', 'Villa', 'Studio', 'Room'],
  'Commercial': ['Office', 'Shop', 'Warehouse', 'Commercial'],
  'Leisure': ['Chalet', 'Hotel', 'Farm'],
  'Land': ['Land', 'Plot'],
  'Whole Properties': ['Building', 'Floor'],
};

// Flattened list of all property types for validation and general use
export const propertyTypes = Object.values(propertyCategories).flat();
export type PropertyType = (typeof propertyTypes)[number];


export const rentalPeriods = ['Daily', 'Weekly', 'Monthly', 'Semi-Annually', 'Yearly'] as const;
export type RentalPeriod = (typeof rentalPeriods)[number];

export const chaletRentalTypes = ['Daily', 'Morning Shift', 'Night Shift', 'Day Use'] as const;
export type ChaletRentalType = (typeof chaletRentalTypes)[number];

export const hotelRentalTypes = ['Regular Night', 'Overnight', 'Day Use', 'Weekly', 'Monthly'] as const;
export type HotelRentalType = (typeof hotelRentalTypes)[number];

export const finishingStatuses = ['Unfinished', 'Semi-finished', 'Finished', 'Super Deluxe'] as const;
export type FinishingStatus = (typeof finishingStatuses)[number];

export type Property = {
  id: string;
  governorate: string;
  title: string;
  description: string;
  type: PropertyType;
  price: number;
  originalPrice?: number;
  currency: 'ILS' | 'USD';
  city: string;
  status: 'pending' | 'approved' | 'rejected' | 'sold' | 'archived';
  rejectionReason?: string;
  location: {
    lat: number;
    lng: number;
  };
  images: string[];
  bedrooms: number;
  bathrooms: number;
  area: number;
  isFeatured?: boolean;
  featuredUntil?: Timestamp;
  for: 'Sale' | 'Rent';
  rentalPeriod?: RentalPeriod;
  chaletPricing?: {
    daily?: number;
    dailyDescription?: string;
    morningShift?: number;
    morningShiftDescription?: string;
    nightShift?: number;
    nightShiftDescription?: string;
    dayUse?: number;
    dayUseDescription?: string;
  };
  hotelPricing?: {
    regularNight?: number;
    regularNightDescription?: string;
    overnight?: number;
    overnightDescription?: string;
    dayUse?: number;
    dayUseDescription?: string;
    weekly?: number;
    monthly?: number;
  };
  seller: {
    name: string;
    avatar: string;
    uid: string;
  };
  createdAt: Timestamp | string; // Allow string for serialized objects
  updatedAt?: Timestamp | string; // Allow string for serialized objects
  // New Fields
  constructionYear?: number;
  finishingStatus?: FinishingStatus;
  floorNumber?: number;
  elevator?: boolean;
  parkingSpots?: number;
  archivedAt?: Timestamp;
  // Rating fields
  averageRating?: number;
  ratingCount?: number;
};

export type City = {
  name: string;
  governorate: string;
  lat: number;
  lng: number;
};

export type UserProfile = {
  uid: string;
  firstName: string;
  lastName: string;
  email: string;
  photoURL?: string | null;
  role: 'buyer' | 'seller' | 'admin';
  createdAt: Timestamp;
  averageRating?: number;
  ratingCount?: number;
  disabled?: boolean;
  lastNameChangedAt?: Timestamp;
  selectedAvatar?: string;
};

export type Booking = {
  id: string;
  buyerId: string;
  buyerName: string;
  buyerAvatar?: string;
  buyerPhone: string;
  idNumber: string;
  birthDate: string;
  propertyId: string;
  governorate: string;
  propertyTitle: string;
  startDate: Timestamp;
  endDate: Timestamp;
  totalPrice: number;
  guests: number;
  notes?: string;
  status: 'pending' | 'approved' | 'cancelled' | 'completed' | 'cancellation-requested';
  cancellationReason?: string;
  createdAt: Timestamp;
  bookingType?: ChaletRentalType | HotelRentalType | RentalPeriod;
}

export type Rating = {
  id: string;
  rating: number;
  comment?: string;
  userId: string;
  propertyId: string;
  bookingId: string;
  governorate: string;
  createdAt: Timestamp;
};

export type Payment = {
  id: string;
  userId: string;
  bookingId: string;
  propertyId: string;
  governorate: string;
  amount: number;
  currency: string;
  method: 'PalPay' | 'Jawwal Pay' | 'Bank Transfer';
  transactionCode: string;
  status: 'pending' | 'paid' | 'failed' | 'refund';
  createdAt: Timestamp;
  propertyTitle?: string;
}

export type Chat = {
  id: string;
  propertyId: string;
  propertyTitle: string;
  propertyImage: string;
  participantIds: string[];
  participants: {
    [key: string]: {
      uid: string;
      name: string;
      avatar: string;
    }
  };
  lastMessage?: {
    text: string;
    senderId: string;
    timestamp: Timestamp;
  };
  unreadCounts: {
    [key: string]: number;
  };
  hasViolation?: boolean;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export type Message = {
  id: string;
  senderId: string;
  text: string;
  timestamp: Timestamp;
  isRead?: boolean;
};

export type RentalMargins = {
  id?: string;
  hourly: number;
  daily: number;
  weekly: number;
  monthly: number;
  semiAnnually: number;
  yearly: number;
};

export type FeaturePricing = {
  id?: string;
  priceFor1Day: number;
  priceFor7Days: number;
  priceFor30Days: number;
};

export type FeatureRequest = {
  id: string;
  propertyId: string;
  propertyTitle: string;
  governorate: string;
  userId: string;
  durationDays: number;
  calculatedPrice: number;
  currency: 'USD' | 'ILS';
  paymentMethod: 'PalPay' | 'Jawwal Pay' | 'Bank Transfer';
  transactionCode: string;
  status: 'pending' | 'approved' | 'rejected';
  rejectionReason?: string;
  createdAt: Timestamp;
  processedAt?: Timestamp;
};
