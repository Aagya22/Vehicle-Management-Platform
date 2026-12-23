import { request } from "@/lib/api";

export type VehicleImage = {
  id: string;
  imageUrl: string;
  isPrimary: boolean;
  displayOrder: number;
};

export type Vehicle = {
  id: string;
  vehicleCode: string;
  name: string;
  brand: string;
  model: string;
  vehicleType: string;
  year: number;
  description: string | null;
  price: string;
  images: VehicleImage[];
};

export type VehicleList = {
  data: Vehicle[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
};

export function getVehicles(page: number, limit: number) {
  return request<VehicleList>(`/vehicles?page=${page}&limit=${limit}`);
}

// The backend has no search or sort yet, so we load up to 100 and filter here.
export async function getAllVehicles(): Promise<Vehicle[]> {
  const list = await getVehicles(1, 100);
  return list.data;
}

// Temporary: the backend has no GET /vehicles/:id yet.
export async function getVehicleById(id: string): Promise<Vehicle | null> {
  const all = await getAllVehicles();
  return all.find((v) => v.id === id) ?? null;
}

// Nepali digit grouping: 5556000 -> NPR 55,56,000
export function formatPrice(price: string) {
  const n = Number(price);
  if (Number.isNaN(n)) return price;
  return `NPR ${n.toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
}

export function getMainImage(images: VehicleImage[]): string | null {
  if (!images || images.length === 0) return null;
  const primary = images.find((i) => i.isPrimary);
  return (primary ?? images[0]).imageUrl;
}

export const BIKE_TYPES = ["MOTORCYCLE", "MOTORBIKE", "BIKE", "SCOOTER"];

export function isBike(type: string) {
  return BIKE_TYPES.includes(type.toUpperCase());
}

// Badge text: every bike type shows as MOTORBIKE
export function typeLabel(type: string) {
  return isBike(type) ? "MOTORBIKE" : type.toUpperCase();
}
