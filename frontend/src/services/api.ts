const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

// Type definitions
export interface Crop {
  id: number;
  name: string;
  scientific_name: string;
  water_factor: number;
  growing_season_days: number;
  category: string;
  water_requirement_mm: number;
  description: string;
}

export interface SoilType {
  id: number;
  name: string;
  retention_factor: number;
  description: string;
  texture_class: string;
}

export interface WeatherData {
  temperature: number;
  humidity: number;
  precipitation: number;
  wind_speed: number;
  weather_code: number;
  latitude: number;
  longitude: number;
  timezone: string;
  daily?: {
    time: string[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
    relative_humidity_2m_mean: number[];
    precipitation_sum: number[];
    wind_speed_10m_max: number[];
  };
}

export interface CalculationResult {
  id: number;
  crop: Crop;
  soil_type: SoilType;
  land_area: number;
  area_unit: string;
  latitude: number;
  longitude: number;
  total_water_liters: number;
  daily_water_liters: number;
  irrigation_efficiency: number;
  water_uptake: number;
  evaporation_loss: number;
  runoff_loss: number;
  weather_data: WeatherData;
  created_at: string;
}

class ApiError extends Error {
  constructor(public status: number, message: string, public data?: any) {
    super(message);
    this.name = 'ApiError';
  }
}

async function fetchWithAuth(endpoint: string, options: RequestInit = {}) {
  const token = sessionStorage.getItem('access_token') || localStorage.getItem('access_token');

  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...options.headers,
  };

  if (token) {
    (headers as Record<string, string>)['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new ApiError(response.status, errorData.detail || 'An error occurred', errorData);
  }

  // Handle 204 No Content
  if (response.status === 204) {
    return null;
  }

  return response.json();
}

// Master Data
export async function fetchCrops(): Promise<Crop[]> {
  const response = await fetch(`${API_URL}/api/crops/`);
  if (!response.ok) throw new Error('Failed to fetch crops');
  return response.json();
}

export async function fetchSoils(): Promise<SoilType[]> {
  const response = await fetch(`${API_URL}/api/soils/`);
  if (!response.ok) throw new Error('Failed to fetch soils');
  return response.json();
}

// Weather
export async function fetchWeather(lat: number, lon: number): Promise<WeatherData> {
  const response = await fetch(`${API_URL}/api/weather/?lat=${lat}&lon=${lon}`);
  if (!response.ok) throw new Error('Failed to fetch weather');
  return response.json();
}

// Calculations
export async function fetchCalculations(): Promise<CalculationResult[]> {
  return fetchWithAuth('/api/calculations/');
}

export async function createCalculation(data: {
  crop: number;
  soil_type: number;
  land_area: number;
  latitude: number;
  longitude: number;
}): Promise<CalculationResult> {
  return fetchWithAuth('/api/calculations/', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function deleteCalculation(id: number): Promise<void> {
  return fetchWithAuth(`/api/calculations/${id}/`, {
    method: 'DELETE',
  });
}

// Chat
export interface FarmChatContext {
  crop?: string;
  soil?: string;
  area_ha?: number;
  per_ha_m3?: number;
  total_water_m3?: number;
  location?: string;
  temperature?: number;
  humidity?: number;
  precipitation?: number;
}

export interface ChatMessage {
  reply: string;
}

export async function sendChatMessage(
  message: string,
  media?: File,
  context?: FarmChatContext
): Promise<ChatMessage> {
  const token = sessionStorage.getItem('access_token') || localStorage.getItem('access_token');

  const formData = new FormData();
  formData.append('message', message);
  if (media) {
    formData.append('media', media);
  }
  if (context) {
    formData.append('context', JSON.stringify(context));
  }

  const headers: HeadersInit = {};
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_URL}/api/chat/`, {
    method: 'POST',
    headers,
    body: formData,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new ApiError(response.status, errorData.error || 'Failed to send message', errorData);
  }

  return response.json();
}

// Auth
export interface AuthResponse {
  access: string;
  refresh: string;
  user?: {
    id: number;
    username: string;
    first_name: string;
    last_name: string;
  };
}

export async function login(username: string, password: string): Promise<AuthResponse> {
  const response = await fetch(`${API_URL}/api/token/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new ApiError(response.status, errorData.detail || 'Login failed', errorData);
  }

  return response.json();
}

export async function register(data: {
  username: string;
  password: string;
  full_name: string;
}): Promise<AuthResponse> {
  const response = await fetch(`${API_URL}/api/register/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new ApiError(response.status, errorData.detail || 'Registration failed', errorData);
  }

  return response.json();
}

export async function refreshToken(refresh: string): Promise<{ access: string }> {
  const response = await fetch(`${API_URL}/api/token/refresh/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refresh }),
  });

  if (!response.ok) {
    throw new ApiError(response.status, 'Token refresh failed');
  }

  return response.json();
}

// Health check
export async function healthCheck(): Promise<{ status: string }> {
  const response = await fetch(`${API_URL}/health/`);
  if (!response.ok) throw new Error('Health check failed');
  return response.json();
}

export { ApiError };
export default {
  fetchCrops,
  fetchSoils,
  fetchWeather,
  fetchCalculations,
  createCalculation,
  deleteCalculation,
  sendChatMessage,
  login,
  register,
  refreshToken,
  healthCheck,
};