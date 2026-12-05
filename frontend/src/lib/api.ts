// Base URL
/*const API_BASE = import.meta.env.VITE_BACKEND_URL
    ? `${import.meta.env.VITE_BACKEND_URL}/api`
    : "http://localhost:8001/api";*/
const API_BASE = "/api";

// ── session storage ───────────────────────────────────────────────────────────

export interface StoredSession {
  accessToken: string;
  refreshToken: string;
  user: UserDto;
  avatarUrl?: string; // stored locally until backend supports it
}

export function getStoredSession(): StoredSession | null {
  try {
    const raw = localStorage.getItem("renteasy_session");
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}

export function saveSession(res: AuthResponse, avatarUrl?: string) {
  const existing = getStoredSession();
  const session: StoredSession = {
    accessToken: res.accessToken,
    refreshToken: res.refreshToken,
    user: res.user,
    avatarUrl: avatarUrl ?? existing?.avatarUrl,
  };
  localStorage.setItem("renteasy_session", JSON.stringify(session));
}

export function updateSessionAvatar(avatarUrl: string) {
  const session = getStoredSession();
  if (session) {
    session.avatarUrl = avatarUrl;
    localStorage.setItem("renteasy_session", JSON.stringify(session));
  }
}

export function clearSession() {
  localStorage.removeItem("renteasy_session");
}

export function loadSession(): StoredSession | null {
  return getStoredSession();
}

// ── auth headers ──────────────────────────────────────────────────────────────

function authHeaders(): Record<string, string> {
  const session = getStoredSession();
  return session?.accessToken
      ? { Authorization: `Bearer ${session.accessToken}` }
      : {};
}

// ── generic request ───────────────────────────────────────────────────────────

/**
 * Thrown instead of a plain Error whenever the backend responds with its
 * structured ErrorResponse shape. `code` carries machine-readable values like
 * "PHONE_NOT_VERIFIED" / "EMAIL_NOT_VERIFIED" so callers can branch on them
 * instead of string-matching `message`; `identifier` carries the phone/email
 * tied to that code, when the backend sent one.
 */
export class ApiError extends Error {
  code?: string;
  identifier?: string;

  constructor(message: string, code?: string, identifier?: string) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.identifier = identifier;
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...authHeaders(),
      ...(options.headers as Record<string, string> | undefined),
    },
  });
  if (res.status === 204) return undefined as T;
  const data = await res.json();
  if (!res.ok) {
    throw new ApiError(
        data.message || data.error || `Request failed (${res.status})`,
        data.errorCode,
        data.identifier
    );
  }
  return data as T;
}

// ── types ─────────────────────────────────────────────────────────────────────

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  user: UserDto;
}

export interface UserDto {
  id: string;
  username: string;
  email: string;
  fullName: string;
  phoneNumber: string;
  role: "USER" | "OWNER" | "ADMIN" | "TENANT";
  phoneVerified?: boolean;
  emailVerified?: boolean;
  createdAt: string;
}

export interface RegisterResponse {
  userId: string;
  username: string;
  email: string;
  phoneNumber: string;
  requiresPhoneVerification: boolean;
  message: string;
}

export type OtpChannel = "PHONE" | "EMAIL";
export type OtpPurpose = "PHONE_VERIFICATION" | "EMAIL_VERIFICATION" | "LOGIN";

export interface OtpVerifyResponse {
  verified: boolean;
  message: string;
  /** Present after a successful PHONE_VERIFICATION or LOGIN — auto-login. */
  auth?: AuthResponse;
}

export interface LoginOtpSendResponse {
  /** The real phone number the code went to — hand this to /verify-otp. */
  identifier: string;
  /** Safe to show in the UI, e.g. "••••••9988". */
  maskedIdentifier: string;
  message: string;
}

export interface PropertyDto {
  id: string;
  title: string;
  description: string;
  type: PropertyType;
  city: string;
  locality: string;
  subArea: string | null;
  subAreaId: number | null;
  landmark: string | null;
  price: number;
  priceUnit: string;
  beds: number | null;
  baths: number | null;
  bhkType: string | null;
  squareFeet: number | null;
  deposit: number | null;
  negotiable: boolean | null;
  furnishing: FurnishingType | null;
  parking: ParkingType | null;
  availableFrom: string | null;
  preferredTenants: string[];
  facing: string | null;
  floor: number | null;
  totalFloors: number | null;
  propertyAge: string | null;
  balcony: number | null;
  isFeatured: boolean;
  isVerified: boolean;
  images: string[];
  videos: string[];
  amenities: string[];
  ownerId: string;
  ownerName: string;
  contactNumber: string;
  status: string;
  foodAvailable: boolean | null;
  pgDetails: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PropertyRequest {
  title: string;
  description?: string;
  type: PropertyType;
  city?: string;
  locality?: string;
  subAreaId: number;
  landmark?: string;
  price: number;
  priceUnit?: string;
  beds?: number;
  baths?: number;
  bhkType?: string;
  squareFeet?: number;
  deposit?: number;
  negotiable?: boolean;
  furnishing?: FurnishingType;
  parking?: ParkingType;
  availableFrom?: string;
  preferredTenants?: string[];
  facing?: string;
  floor?: number;
  totalFloors?: number;
  propertyAge?: string;
  balcony?: number;
  isFeatured?: boolean;
  isVerified?: boolean;
  images?: string[];
  videos?: string[];
  amenities?: string[];
  contactNumber?: string;
  status?: string;
  /** Tiffin/food service available — non-PG listings only. */
  foodAvailable?: boolean;
  pgDetails?: PgDetailsRequest;
}

export interface PropertyFilters {
  city?: string;
  stateId?: number;
  cityId?: number;
  areaId?: number;
  subAreaId?: number;
  q?: string;
  type?: PropertyType;
  types?: PropertyType[];
  minPrice?: number;
  maxPrice?: number;
  bhkType?: string;
  bhkTypes?: string[];
  furnishing?: FurnishingType[];
  parking?: ParkingType[];
  tenants?: string[];
  pets?: string[];
  food?: string[];
  drinking?: string[];
  priceUnits?: string[];
  security?: string[];
  pgFor?: string[];
  sharing?: string[];
  verifiedOnly?: boolean;
  sort?: "relevance" | "price_asc" | "price_desc" | "newest";
}

export interface PgDetailsRequest {
  pgFor?: string;
  totalBeds?: number;
  availableBeds?: number;
  sharingTypes?: string[];
  rentSingle?: number;
  rentDouble?: number;
  rentTriple?: number;
  rentFour?: number;
  rentDorm?: number;
  noticePeriod?: string;
  attachedBathroom?: boolean;
  acRooms?: boolean;
  mealsIncluded?: boolean;
  mealTimes?: string[];
  vegOnly?: boolean;
  gateClosing?: string;
  smokingAllowed?: boolean;
  drinkingAllowed?: boolean;
  guestsAllowed?: boolean;
  oppositeSex?: boolean;
}

export type PropertyType = "PG" | "ROOM" | "APARTMENT" | "FLAT" | "VILLA" | "COMMERCIAL" | "FLATMATES";
export type FurnishingType = "FULLY" | "SEMI" | "UNFURNISHED";
export type ParkingType = "BIKE" | "CAR" | "BOTH" | "NONE";
export type UserRole = "USER" | "OWNER" | "ADMIN" | "TENANT";

// Backwards-compat alias
export type Property = PropertyDto;

// ── Cloudinary image upload ───────────────────────────────────────────────────
// 1. Sign up free at cloudinary.com
// 2. Copy Cloud Name from dashboard
// 3. Settings > Upload > Upload presets > Add preset > set Unsigned
// 4. Add to .env: VITE_CLOUDINARY_CLOUD_NAME=xxx  VITE_CLOUDINARY_UPLOAD_PRESET=xxx

const CLOUDINARY_CLOUD = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME ?? "";
const CLOUDINARY_PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET ?? "rentpeeasy_unsigned";

export async function uploadImageToCloudinary(file: File): Promise<string> {
  if (!CLOUDINARY_CLOUD) {
    throw new Error("Cloudinary not configured. Add VITE_CLOUDINARY_CLOUD_NAME to your .env file.");
  }
  const formData = new FormData();
  formData.append("file", file);
  formData.append("upload_preset", CLOUDINARY_PRESET);
  formData.append("folder", "rentpeeasy");

  const res = await fetch(
      `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD}/image/upload`,
      { method: "POST", body: formData }
  );
  const data = await res.json();
  if (!res.ok || !data.secure_url) throw new Error(data.error?.message ?? "Image upload failed");
  return data.secure_url as string;
}

export async function uploadMediaToCloudinary(file: File): Promise<string> {
  if (!CLOUDINARY_CLOUD) {
    throw new Error("Cloudinary not configured. Add VITE_CLOUDINARY_CLOUD_NAME to your .env file.");
  }
  const isVideo = file.type.startsWith("video/");
  const resourceType = isVideo ? "video" : "image";
  const formData = new FormData();
  formData.append("file", file);
  formData.append("upload_preset", CLOUDINARY_PRESET);
  formData.append("folder", "rentpeeasy");

  const res = await fetch(
      `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD}/${resourceType}/upload`,
      { method: "POST", body: formData }
  );
  const data = await res.json();
  if (!res.ok || !data.secure_url) throw new Error(data.error?.message ?? "Media upload failed");
  return data.secure_url as string;
}

// ── API methods ───────────────────────────────────────────────────────────────

export const api = {
  async login(username: string, password: string): Promise<AuthResponse> {
    return request<AuthResponse>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ username, password }),
    });
  },

  async register(data: {
    username: string;
    email: string;
    password: string;
    fullName?: string;
    phoneNumber: string;
    role: "USER" | "TENANT" | "OWNER";
  }): Promise<RegisterResponse> {
    return request<RegisterResponse>("/auth/register", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  async sendOtp(identifier: string, channel: OtpChannel, purpose: OtpPurpose): Promise<OtpVerifyResponse> {
    return request<OtpVerifyResponse>("/auth/otp/send", {
      method: "POST",
      body: JSON.stringify({ identifier, channel, purpose }),
    });
  },

  /** Passwordless login OTP, by username — no phone number asked up front. */
  async sendLoginOtp(username: string): Promise<LoginOtpSendResponse> {
    return request<LoginOtpSendResponse>("/auth/otp/login/send", {
      method: "POST",
      body: JSON.stringify({ username }),
    });
  },

  async verifyOtp(identifier: string, channel: OtpChannel, purpose: OtpPurpose, code: string): Promise<OtpVerifyResponse> {
    return request<OtpVerifyResponse>("/auth/otp/verify", {
      method: "POST",
      body: JSON.stringify({ identifier, channel, purpose, code }),
    });
  },

  async refreshToken(refreshToken: string): Promise<AuthResponse> {
    return request<AuthResponse>("/auth/refresh", {
      method: "POST",
      body: JSON.stringify({ refreshToken }),
    });
  },

  async logout(): Promise<void> {
    try { await request<void>("/auth/logout", { method: "POST" }); } catch { }
  },

  async getProperties(filters?: PropertyFilters): Promise<PropertyDto[]> {
    const params = new URLSearchParams();

    const appendAll = (key: string, values?: string[]) => {
      values?.filter(Boolean).forEach((value) => params.append(key, value));
    };

    if (filters?.city) params.set("city", filters.city);
    if (filters?.stateId != null) params.set("stateId", String(filters.stateId));
    if (filters?.cityId != null) params.set("cityId", String(filters.cityId));
    if (filters?.areaId != null) params.set("areaId", String(filters.areaId));
    if (filters?.subAreaId != null) params.set("subAreaId", String(filters.subAreaId));
    if (filters?.q) params.set("q", filters.q);
    if (filters?.type) params.set("type", filters.type);

    appendAll("types", filters?.types);

    if (filters?.minPrice != null) params.set("minPrice", String(filters.minPrice));
    if (filters?.maxPrice != null) params.set("maxPrice", String(filters.maxPrice));

    if (filters?.bhkType) params.set("bhkType", filters.bhkType);
    appendAll("bhkTypes", filters?.bhkTypes);

    appendAll("furnishing", filters?.furnishing);
    appendAll("parking", filters?.parking);
    appendAll("tenants", filters?.tenants);
    appendAll("pets", filters?.pets);
    appendAll("food", filters?.food);
    appendAll("drinking", filters?.drinking);
    appendAll("priceUnits", filters?.priceUnits);
    appendAll("security", filters?.security);
    appendAll("pgFor", filters?.pgFor);
    appendAll("sharing", filters?.sharing);

    if (filters?.verifiedOnly) params.set("verifiedOnly", "true");
    if (filters?.sort) params.set("sort", filters.sort);

    const qs = params.toString();
    return request<PropertyDto[]>(`/properties${qs ? `?${qs}` : ""}`);
  },

  async getFeaturedProperties(): Promise<PropertyDto[]> {
    return request<PropertyDto[]>("/properties/featured");
  },

  async getProperty(id: string): Promise<PropertyDto> {
    return request<PropertyDto>(`/properties/${id}`);
  },

  async createProperty(data: PropertyRequest): Promise<PropertyDto> {
    return request<PropertyDto>("/properties", { method: "POST", body: JSON.stringify(data) });
  },

  async updateProperty(id: string, data: PropertyRequest): Promise<PropertyDto> {
    return request<PropertyDto>(`/properties/${id}`, { method: "PUT", body: JSON.stringify(data) });
  },

  async deleteProperty(id: string): Promise<void> {
    return request<void>(`/properties/${id}`, { method: "DELETE" });
  },

  async getFavorites(): Promise<PropertyDto[]> {
    return request<PropertyDto[]>("/favorites");
  },

  async addFavorite(propertyId: string): Promise<void> {
    return request<void>(`/favorites/${propertyId}`, { method: "POST" });
  },

  async removeFavorite(propertyId: string): Promise<void> {
    return request<void>(`/favorites/${propertyId}`, { method: "DELETE" });
  },

  async getLocationStates(): Promise<LocationOption[]> {
    return request<LocationOption[]>("/locations/states");
  },

  async getLocationCities(stateId: number): Promise<LocationOption[]> {
    return request<LocationOption[]>(
        `/locations/cities?stateId=${encodeURIComponent(stateId)}`
    );
  },

  async getLocationAreas(cityId: number): Promise<LocationOption[]> {
    return request<LocationOption[]>(
        `/locations/areas?cityId=${encodeURIComponent(cityId)}`
    );
  },

  async getLocationSubAreas(areaId: number): Promise<LocationOption[]> {
    return request<LocationOption[]>(
        `/locations/sub-areas?areaId=${encodeURIComponent(areaId)}`
    );
  },
};

export async function tryRefreshSession(): Promise<boolean> {
  const session = loadSession();
  if (!session?.refreshToken) return false;
  try {
    const fresh = await api.refreshToken(session.refreshToken);
    saveSession(fresh, session.avatarUrl);
    return true;
  } catch {
    clearSession();
    return false;
  }
}

export function formatPrice(price: number | null | undefined): string {
  if (price == null) return "Price on request";
  return `₹${price.toLocaleString("en-IN")}`;
}

export function formatLocation(
    p: Pick<
        PropertyDto,
        "landmark" | "subArea" | "locality" | "city"
    >
): string {
  return [
    p.landmark,
    p.subArea,
    p.locality,
    p.city,
  ]
      .filter(Boolean)
      .join(", ");
}

export interface LocationOption {
  id: number;
  name: string;
  // Populated only by getLocationAreas() — each area's own sub-areas,
  // fetched in one request so the home search box can suggest both.
  subAreas?: LocationOption[];
}