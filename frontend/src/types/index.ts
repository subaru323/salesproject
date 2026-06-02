export interface GeoPoint {
  lat: number;
  lng: number;
}

export interface Freshness {
  alive: number;
  sold: number;
}

export interface SalePost {
  id: string;
  userId: string;
  storeName: string;
  productName: string;
  originalPrice: number;
  discountRate: number;
  discountedPrice: number;
  category: string;
  location: GeoPoint;
  expiresAt: string;
  imageUrl?: string;
  createdAt: string;
  freshness: Freshness;
  distanceKm?: number;
}

export type Category =
  | "肉類"
  | "野菜"
  | "飲料"
  | "惣菜"
  | "菓子"
  | "その他";

export const CATEGORIES: Category[] = [
  "肉類",
  "野菜",
  "飲料",
  "惣菜",
  "菓子",
  "その他",
];

export interface User {
  id: string;
  displayName: string;
  rank: number;
  totalPosts: number;
  createdAt: string;
}

export interface NotificationSettings {
  id: string;
  userId: string;
  categories: Category[];
  radiusKm: number;
  fcmToken: string;
}

export interface OcrResult {
  productName?: string | null;
  originalPrice?: number | null;
  discountedPrice?: number | null;
  discountRate?: number | null;
}
