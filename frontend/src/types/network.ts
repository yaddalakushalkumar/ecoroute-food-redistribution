export type ThemeMode = 'dark' | 'light';

export type ViewTab = 'dashboard' | 'network' | 'analytics' | 'donor' | 'ngo';

export type AlgorithmId = 'greedy' | 'dijkstra' | 'weighted';

export type FoodCategory = 'Hot Meal' | 'Refrigerated' | 'Dry Goods' | 'Bakery' | 'Fresh Produce';

export type StorageTag = 'Refrigerated' | 'Hot Meal' | 'Dry Goods';

export type DietaryTag = 'Vegetarian' | 'Vegan' | 'Non-Veg' | 'Halal / Mixed';

export type NodeKind = 'donor' | 'recipient' | 'courier';

export interface Coordinates {
  x: number; // SVG Canvas X (0 - 1000)
  y: number; // SVG Canvas Y (0 - 600)
  lat: number;
  lon: number;
}

export interface NetworkNode {
  id: string;
  name: string;
  kind: NodeKind;
  subtitle: string;
  address: string;
  coords: Coordinates;
  // Donor fields
  donorCategory?: string;
  // Recipient fields
  totalCapacityKg?: number;
  currentLoadKg?: number;
  demandKg?: number;
  hasColdStorage?: boolean;
  dietaryPreference?: string;
  priorityLevel?: 'high' | 'normal';
  // Courier fields
  vehicleType?: string;
  maxPayloadKg?: number;
  speedKmh?: number;
  status?: 'available' | 'en_route';
}

export interface SurplusBatch {
  id: string;
  donorId: string;
  donorName: string;
  itemName: string;
  category: FoodCategory;
  storageTag: StorageTag;
  dietaryTag: DietaryTag;
  quantityKg: number;
  expiryMinutes: number; // live countdown in minutes
  initialShelfLifeMinutes: number;
  urgencyScore: number; // 0 - 100
  status: 'available' | 'matched' | 'confirmed' | 'expired';
  createdAt: number;
}

export interface RouteMatch {
  id: string;
  batchId: string;
  itemName: string;
  category: FoodCategory;
  storageTag: StorageTag;
  dietaryTag: DietaryTag;
  donorId: string;
  donorName: string;
  recipientId: string;
  recipientName: string;
  courierId: string;
  courierName: string;
  courierVehicle: string;
  quantityKg: number;
  mealsCount: number;
  expiryMinutes: number;
  urgencyScore: number;
  matchScore: number; // 0 - 100
  distanceKm: number;
  etaMinutes: number;
  /** Ordered SVG coordinates along the computed road graph path (Courier -> Donor -> Recipient) */
  pathPoints: { x: number; y: number }[];
  /** Donor -> Recipient direct/road segment points */
  deliveryPathPoints: { x: number; y: number }[];
  status: 'in_transit' | 'confirmed';
  confirmedAt?: number;
  spoiledInTransit?: boolean;
  reason: string;
}

export interface AlgorithmMetrics {
  algorithmId: AlgorithmId;
  algorithmName: string;
  timeComplexity: string;
  totalDistanceKm: number;
  spoilagePreventedPct: number;
  avgDeliveryTimeMins: number;
  executionTimeMs: number;
  totalFoodRescuedKg: number;
  mealsProvided: number;
  co2PreventedKg: number;
  efficiencyPct: number;
  spoiledKg: number;
  matchedCount: number;
}

export interface HourlyFlowPoint {
  hour: string;
  surplusKg: number;
  matchedKg: number;
  demandKg: number;
}

export interface RoadEdge {
  from: string;
  to: string;
  weightKm: number;
}

export interface RoadWaypoint {
  id: string;
  x: number;
  y: number;
  lat: number;
  lon: number;
}

export interface BackendSummary {
  status: 'online' | 'offline' | 'checking';
  donorsCount: number;
  recipientsCount: number;
  volunteersCount: number;
  activeBatchesCount: number;
  totalSurplusKg: number;
  deliveriesCount: number;
  lastCheckedAt?: string;
}
