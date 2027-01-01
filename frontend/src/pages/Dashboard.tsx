import React, { useState, useEffect, useCallback, useMemo } from 'react';
import toast from 'react-hot-toast';
import {
  SlidersHorizontal,
  History,
  GitCompare,
  Download,
  Settings,
  Crosshair,
  Search,
  Calculator,
  CheckCircle2,
  Loader2,
  Trash2,
  X,
  Droplets,
  Sprout,
  Layers,
  MapPin,
  FileSpreadsheet,
  FileJson,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  LabelList,
} from 'recharts';
import MapSelector from '../components/MapSelector';
import {
  fetchCrops,
  fetchSoils,
  fetchWeather,
  fetchCalculations,
  createCalculation,
  deleteCalculation,
  type Crop,
  type SoilType,
  type WeatherData,
  type CalculationResult,
  type FarmChatContext,
} from '../services/api';
import type { NavSection } from '../App';

interface DashboardProps {
  isDarkMode?: boolean;
  activeSection?: NavSection;
  onSelectSection?: (section: NavSection) => void;
  onContextChange?: (context: FarmChatContext) => void;
}

type AreaUnit = 'hectares' | 'acres' | 'sqm';
type IrrigationMethod = 'flood' | 'sprinkler' | 'drip';

interface CropMeta {
  scientific: string;
  requirementLabel: string;
  baseM3PerHa: number;
  yieldTonPerHa: number;
  days: number;
  risk: 'Low Risk' | 'Moderate' | 'High Risk';
}

const CROP_META: Record<string, CropMeta> = {
  rice: { scientific: 'Oryza sativa', requirementLabel: 'High water requirement', baseM3PerHa: 9000, yieldTonPerHa: 7.02, days: 120, risk: 'Low Risk' },
  paddy: { scientific: 'Oryza sativa', requirementLabel: 'High water requirement', baseM3PerHa: 9000, yieldTonPerHa: 7.02, days: 120, risk: 'Low Risk' },
  wheat: { scientific: 'Triticum aestivum', requirementLabel: 'Moderate water requirement', baseM3PerHa: 5200, yieldTonPerHa: 4.8, days: 120, risk: 'Low Risk' },
  maize: { scientific: 'Zea mays', requirementLabel: 'Moderate water requirement', baseM3PerHa: 6400, yieldTonPerHa: 6.1, days: 110, risk: 'Moderate' },
  cotton: { scientific: 'Gossypium hirsutum', requirementLabel: 'Moderate-high requirement', baseM3PerHa: 8200, yieldTonPerHa: 3.2, days: 150, risk: 'Moderate' },
  sugarcane: { scientific: 'Saccharum officinarum', requirementLabel: 'Very high water requirement', baseM3PerHa: 16500, yieldTonPerHa: 78.0, days: 300, risk: 'High Risk' },
  chickpea: { scientific: 'Cicer arietinum', requirementLabel: 'Low water requirement', baseM3PerHa: 3400, yieldTonPerHa: 2.1, days: 100, risk: 'Low Risk' },
  banana: { scientific: 'Musa acuminata', requirementLabel: 'High water requirement', baseM3PerHa: 11200, yieldTonPerHa: 35.0, days: 240, risk: 'High Risk' },
};

const SOIL_META: Record<string, { retentionPct: number; capacityLabel: string; multiplier: number }> = {
  sandy: { retentionPct: 42, capacityLabel: 'Low water retention capacity', multiplier: 1.31 },
  'sandy loam': { retentionPct: 58, capacityLabel: 'Moderate-low retention capacity', multiplier: 1.13 },
  loam: { retentionPct: 68, capacityLabel: 'Balanced water retention capacity', multiplier: 1.055 },
  loamy: { retentionPct: 68, capacityLabel: 'Balanced water retention capacity', multiplier: 1.055 },
  'clay loam': { retentionPct: 78, capacityLabel: 'High water retention capacity', multiplier: 1.0 },
  clayey: { retentionPct: 78, capacityLabel: 'High water retention capacity', multiplier: 1.0 },
  clay: { retentionPct: 84, capacityLabel: 'Very high water retention capacity', multiplier: 1.028 },
  black: { retentionPct: 80, capacityLabel: 'High moisture-holding black soil', multiplier: 0.96 },
  red: { retentionPct: 55, capacityLabel: 'Moderate drainage red soil', multiplier: 1.15 },
};

const FALLBACK_CROPS: Crop[] = [
  { id: 1, name: 'Rice (Paddy)', scientific_name: 'Oryza sativa', water_factor: 2.5, growing_season_days: 120, category: 'Cereal', water_requirement_mm: 900, description: 'High water requirement' },
  { id: 27, name: 'Wheat', scientific_name: 'Triticum aestivum', water_factor: 1.0, growing_season_days: 120, category: 'Cereal', water_requirement_mm: 520, description: 'Moderate water requirement' },
  { id: 2, name: 'Maize', scientific_name: 'Zea mays', water_factor: 1.2, growing_season_days: 110, category: 'Cereal', water_requirement_mm: 640, description: 'Moderate water requirement' },
  { id: 20, name: 'Cotton', scientific_name: 'Gossypium hirsutum', water_factor: 0.9, growing_season_days: 150, category: 'Fiber', water_requirement_mm: 820, description: 'Moderate-high requirement' },
  { id: 23, name: 'Sugarcane', scientific_name: 'Saccharum officinarum', water_factor: 2.2, growing_season_days: 300, category: 'Cash Crop', water_requirement_mm: 1650, description: 'Very high water requirement' },
];

const FALLBACK_SOILS: SoilType[] = [
  { id: 1, name: 'Sandy', retention_factor: 0.6, description: 'Low water retention capacity', texture_class: 'Coarse' },
  { id: 4, name: 'Sandy Loam', retention_factor: 0.8, description: 'Moderate-low retention capacity', texture_class: 'Moderately Coarse' },
  { id: 2, name: 'Loam', retention_factor: 1.0, description: 'Balanced water retention capacity', texture_class: 'Medium' },
  { id: 5, name: 'Clay Loam', retention_factor: 1.5, description: 'High water retention capacity', texture_class: 'Fine' },
  { id: 3, name: 'Clay', retention_factor: 1.4, description: 'Very high water retention capacity', texture_class: 'Very Fine' },
];

function getCropMeta(crop: Crop | null): CropMeta {
  if (!crop) return CROP_META.rice;
  const key = crop.name.toLowerCase();
  for (const [k, meta] of Object.entries(CROP_META)) {
    if (key.includes(k)) return meta;
  }
  const baseM3PerHa = Math.round((crop.water_factor || 1.2) * 3600);
  const risk: CropMeta['risk'] =
    baseM3PerHa >= 11000 ? 'High Risk' : baseM3PerHa >= 6400 ? 'Moderate' : 'Low Risk';
  return {
    scientific: crop.scientific_name || `${crop.name} sp.`,
    requirementLabel:
      baseM3PerHa >= 10000
        ? 'High water requirement'
        : baseM3PerHa >= 6000
          ? 'Moderate water requirement'
          : 'Low water requirement',
    baseM3PerHa,
    yieldTonPerHa: Number((baseM3PerHa / 1300).toFixed(2)),
    days: crop.growing_season_days || 120,
    risk,
  };
}

function getSoilMeta(soil: SoilType | null) {
  if (!soil) return SOIL_META['clay loam'];
  const key = soil.name.toLowerCase();
  for (const [k, meta] of Object.entries(SOIL_META)) {
    if (key === k || key.includes(k)) return meta;
  }
  const retentionPct = Math.min(92, Math.max(35, Math.round((soil.retention_factor || 1) * 52)));
  return {
    retentionPct,
    capacityLabel:
      retentionPct >= 75
        ? 'High water retention capacity'
        : retentionPct >= 60
          ? 'Balanced water retention capacity'
          : 'Low water retention capacity',
    multiplier: Number((1.45 - Math.min(0.6, (soil.retention_factor || 1) * 0.3)).toFixed(3)),
  };
}

export default function Dashboard({
  activeSection = 'dashboard',
  onSelectSection,
  onContextChange,
}: DashboardProps) {
  const [crops, setCrops] = useState<Crop[]>(FALLBACK_CROPS);
  const [soils, setSoils] = useState<SoilType[]>(FALLBACK_SOILS);
  const [selectedCrop, setSelectedCrop] = useState<Crop>(FALLBACK_CROPS[0]);
  const [selectedSoil, setSelectedSoil] = useState<SoilType>(FALLBACK_SOILS[3]);
  const [landAreaInput, setLandAreaInput] = useState<string>('12.5');
  const [areaUnit, setAreaUnit] = useState<AreaUnit>('hectares');
  const [location, setLocation] = useState<{ lat: number; lon: number; name: string }>({
    lat: 31.52,
    lon: 75.85,
    name: 'Punjab, India (Semi-Arid Region)',
  });
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [history, setHistory] = useState<CalculationResult[]>([]);
  const [lastCalculation, setLastCalculation] = useState<CalculationResult | null>(null);

  const [loading, setLoading] = useState(false);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [showMap, setShowMap] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [irrigationMethod, setIrrigationMethod] = useState<IrrigationMethod>('drip');

  // Committed state used by KPIs, charts, matrix, and heatmap (only updates on "Calculate Water Footprint")
  const [appliedCrop, setAppliedCrop] = useState<Crop>(FALLBACK_CROPS[0]);
  const [appliedSoil, setAppliedSoil] = useState<SoilType>(FALLBACK_SOILS[3]);
  const [appliedAreaHa, setAppliedAreaHa] = useState<number>(12.5);
  const [appliedIrrigation, setAppliedIrrigation] = useState<IrrigationMethod>('drip');

  // Load master data (crops & soils) from Django backend
  useEffect(() => {
    let mounted = true;
    const loadMaster = async () => {
      try {
        const [cropsData, soilsData] = await Promise.all([fetchCrops(), fetchSoils()]);
        if (!mounted) return;
        if (cropsData.length > 0) {
          setCrops(cropsData);
          const rice = cropsData.find((c) => c.name.toLowerCase().includes('rice')) || cropsData[0];
          setSelectedCrop(rice);
          setAppliedCrop(rice);
        }
        if (soilsData.length > 0) {
          setSoils(soilsData);
          const clay =
            soilsData.find((s) => s.name.toLowerCase().includes('clay')) ||
            soilsData.find((s) => s.name.toLowerCase().includes('loam')) ||
            soilsData[0];
          setSelectedSoil(clay);
          setAppliedSoil(clay);
        }
      } catch {
        // Keep fallback data silently if backend is still waking up
      }
    };
    loadMaster();
    return () => {
      mounted = false;
    };
  }, []);

  // Load history from backend
  const loadHistory = useCallback(async () => {
    const token = sessionStorage.getItem('access_token') || localStorage.getItem('access_token');
    if (!token) return;
    try {
      const data = await fetchCalculations();
      if (Array.isArray(data)) {
        setHistory(data);
      }
    } catch {
      // Non-blocking
    }
  }, []);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  // Fetch weather when location changes
  useEffect(() => {
    let mounted = true;
    const loadWeather = async () => {
      setWeatherLoading(true);
      try {
        const data = await fetchWeather(location.lat, location.lon);
        if (mounted) setWeather(data);
      } catch {
        // Keep UI responsive even if weather endpoint fails
      } finally {
        if (mounted) setWeatherLoading(false);
      }
    };
    loadWeather();
    return () => {
      mounted = false;
    };
  }, [location.lat, location.lon]);

  // Sync top navigation Historical Records tab with modal/view
  useEffect(() => {
    if (activeSection === 'historical-records') {
      loadHistory();
    }
  }, [activeSection, loadHistory]);

  // Area in hectares
  const areaInHectares = useMemo(() => {
    const raw = parseFloat(landAreaInput);
    if (isNaN(raw) || raw <= 0) return 0;
    if (areaUnit === 'acres') return Number((raw / 2.47105).toFixed(2));
    if (areaUnit === 'sqm') return Number((raw / 10000).toFixed(4));
    return raw;
  }, [landAreaInput, areaUnit]);

  const areaInSqm = useMemo(() => Math.round(areaInHectares * 10000), [areaInHectares]);

  // Slider value (always in hectares, clamped 0..50)
  const sliderHaValue = Math.min(50, Math.max(0, areaInHectares));

  const handleSliderChange = (val: number) => {
    if (areaUnit === 'hectares') {
      setLandAreaInput(String(val));
    } else if (areaUnit === 'acres') {
      setLandAreaInput((val * 2.47105).toFixed(1));
    } else {
      setLandAreaInput(String(Math.round(val * 10000)));
    }
  };

  // Draft helper metadata for input form hints
  const draftCropMeta = useMemo(() => getCropMeta(selectedCrop), [selectedCrop]);
  const draftSoilMeta = useMemo(() => getSoilMeta(selectedSoil), [selectedSoil]);

  const hasPendingChanges =
    selectedCrop?.id !== appliedCrop?.id ||
    selectedSoil?.id !== appliedSoil?.id ||
    areaInHectares !== appliedAreaHa ||
    irrigationMethod !== appliedIrrigation;

  // Core agronomic metrics (computed from committed state after clicking Calculate)
  const metrics = useMemo(() => {
    const cropMeta = getCropMeta(appliedCrop);
    const soilMeta = getSoilMeta(appliedSoil);
    const irrigationFactor =
      appliedIrrigation === 'drip' ? 1.0 : appliedIrrigation === 'sprinkler' ? 1.08 : 1.18;

    const perHaM3 = Math.round(cropMeta.baseM3PerHa * soilMeta.multiplier * irrigationFactor);
    const totalM3 = Math.round(perHaM3 * appliedAreaHa);

    // Blue / Green / Grey split (54% Blue, 36% Green, 10% Grey)
    const blueM3 = Math.round(totalM3 * 0.54);
    const greenM3 = Math.round(totalM3 * 0.36);
    const greyM3 = Math.max(0, totalM3 - blueM3 - greenM3);

    const retentionPct = soilMeta.retentionPct;
    const retentionStatus =
      retentionPct >= 75 ? 'Optimal' : retentionPct >= 58 ? 'Moderate' : 'Low';

    const estYieldTons = Number((cropMeta.yieldTonPerHa * appliedAreaHa).toFixed(1));
    const efficiencyKgPerM3 =
      totalM3 > 0 ? Number(((estYieldTons * 1000) / totalM3).toFixed(2)) : 0;

    const regionalAvgDelta = Number(
      (((soilMeta.multiplier - 1.14) / 1.14) * 100).toFixed(1)
    );

    return {
      cropMeta,
      soilMeta,
      perHaM3,
      totalM3,
      blueM3,
      greenM3,
      greyM3,
      retentionPct,
      retentionStatus,
      estYieldTons,
      efficiencyKgPerM3,
      regionalAvgDelta,
    };
  }, [appliedCrop, appliedSoil, appliedAreaHa, appliedIrrigation]);

  // Keep Chatbot synced with the active dashboard farm selection & calculated metrics
  useEffect(() => {
    onContextChange?.({
      crop: appliedCrop.name,
      soil: appliedSoil.name,
      area_ha: appliedAreaHa,
      per_ha_m3: metrics.perHaM3,
      total_water_m3: metrics.totalM3,
      location: location.name,
      temperature: weather?.temperature,
      humidity: weather?.humidity,
      precipitation: weather?.precipitation,
    });
  }, [
    appliedCrop.name,
    appliedSoil.name,
    appliedAreaHa,
    metrics.perHaM3,
    metrics.totalM3,
    location.name,
    weather?.temperature,
    weather?.humidity,
    weather?.precipitation,
    onContextChange,
  ]);

  // Growth stage curve data (m³/ha/day)
  const growthStageData = useMemo(() => {
    const scale = metrics.perHaM3 / 9000;
    return [
      { day: 0, stage: 'Initial', range: 'Days 1-20', value: Math.round(18 * scale) },
      { day: 20, stage: 'Initial', range: 'Days 1-20', value: Math.round(25 * scale) },
      { day: 40, stage: 'Vegetative', range: 'Days 21-50', value: Math.round(65 * scale) },
      { day: 60, stage: 'Flowering', range: 'Days 34-60', value: Math.round(139 * scale) },
      { day: 80, stage: 'Yield Formation', range: 'Days 61-100', value: Math.round(85 * scale) },
      { day: 100, stage: 'Yield Formation', range: 'Days 61-100', value: Math.round(52 * scale) },
      { day: 120, stage: 'Ripening', range: 'Days 101-120', value: Math.round(30 * scale) },
    ];
  }, [metrics.perHaM3]);

  // Bar chart data: Water footprint by Soil Type for calculated crop
  const soilComparisonData = useMemo(() => {
    const cropMeta = getCropMeta(appliedCrop);
    return soils.map((soil) => {
      const sMeta = getSoilMeta(soil);
      const value = Math.round(cropMeta.baseM3PerHa * sMeta.multiplier);
      const isSelected = appliedSoil?.id === soil.id;
      return {
        id: soil.id,
        name: soil.name,
        displayName: isSelected ? `${soil.name}` : soil.name,
        value,
        isSelected,
      };
    });
  }, [soils, appliedCrop, appliedSoil]);

  // Comparison Matrix table rows
  const comparisonMatrixRows = useMemo(() => {
    const featured = crops.slice(0, 5);
    return featured.map((crop, idx) => {
      const cMeta = getCropMeta(crop);
      const soilForRow =
        idx === 0
          ? appliedSoil
          : soils[idx % soils.length] || appliedSoil;
      const sMeta = getSoilMeta(soilForRow);
      const perHa = Math.round(cMeta.baseM3PerHa * sMeta.multiplier);
      const totalNeeded = Math.round(perHa * appliedAreaHa);
      const risk: CropMeta['risk'] =
        perHa >= 13000 ? 'High Risk' : perHa >= 6400 && perHa < 9000 ? 'Moderate' : cMeta.risk;
      return {
        crop,
        soilName: soilForRow.name,
        perHa,
        totalNeeded,
        risk,
      };
    });
  }, [crops, soils, appliedSoil, appliedAreaHa]);

  // Detect browser geolocation
  const handleDetectLocation = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported by your browser');
      return;
    }
    toast.loading('Detecting location...', { id: 'geo' });
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`
          );
          const data = await res.json();
          const name =
            data.display_name?.split(',').slice(0, 3).join(', ') ||
            `${latitude.toFixed(2)}° N, ${longitude.toFixed(2)}° E`;
          setLocation({ lat: latitude, lon: longitude, name });
          toast.success('Location detected!', { id: 'geo' });
        } catch {
          setLocation({
            lat: latitude,
            lon: longitude,
            name: `${latitude.toFixed(2)}° N, ${longitude.toFixed(2)}° E`,
          });
          toast.success('Location detected!', { id: 'geo' });
        }
      },
      () => {
        toast.error('Unable to retrieve location', { id: 'geo' });
      }
    );
  };

  // Calculate & persist to Django backend
  const handleCalculate = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!selectedCrop || !selectedSoil || areaInHectares <= 0) {
      toast.error('Please enter a valid crop, soil type, and land area.');
      return;
    }

    // Commit form inputs to dashboard analytics
    setAppliedCrop(selectedCrop);
    setAppliedSoil(selectedSoil);
    setAppliedAreaHa(areaInHectares);
    setAppliedIrrigation(irrigationMethod);

    setLoading(true);
    try {
      const saved = await createCalculation({
        crop: selectedCrop.id,
        soil_type: selectedSoil.id,
        land_area: areaInHectares,
        latitude: location.lat,
        longitude: location.lon,
      });
      setLastCalculation(saved);
      toast.success('Water footprint calculated & saved!');
      loadHistory();
    } catch {
      toast.success('Water footprint calculated!');
    } finally {
      setLoading(false);
    }
  };

  // Export report (JSON or CSV)
  const handleExportReport = (format: 'json' | 'csv' = 'json') => {
    const payload = {
      generatedAt: new Date().toISOString(),
      crop: selectedCrop.name,
      scientificName: metrics.cropMeta.scientific,
      soilType: selectedSoil.name,
      landAreaHectares: areaInHectares,
      location: location.name,
      coordinates: `${location.lat.toFixed(2)}, ${location.lon.toFixed(2)}`,
      irrigationMethod,
      totalWaterFootprintM3: metrics.totalM3,
      waterPerHectareM3: metrics.perHaM3,
      breakdownM3: {
        blueWater: metrics.blueM3,
        greenWater: metrics.greenM3,
        greyWater: metrics.greyM3,
      },
      soilRetentionIndexPct: metrics.retentionPct,
      waterEfficiencyKgPerM3: metrics.efficiencyKgPerM3,
      estimatedYieldMetricTons: metrics.estYieldTons,
      backendRecordId: lastCalculation?.id ?? null,
    };

    if (format === 'csv') {
      const rows = [
        ['Metric', 'Value'],
        ['Crop', payload.crop],
        ['Soil Type', payload.soilType],
        ['Land Area (ha)', String(payload.landAreaHectares)],
        ['Location', `"${payload.location}"`],
        ['Total Water Footprint (m3)', String(payload.totalWaterFootprintM3)],
        ['Per Hectare (m3/ha)', String(payload.waterPerHectareM3)],
        ['Blue Water (m3)', String(payload.breakdownM3.blueWater)],
        ['Green Water (m3)', String(payload.breakdownM3.greenWater)],
        ['Grey Water (m3)', String(payload.breakdownM3.greyWater)],
        ['Soil Retention Index (%)', String(payload.soilRetentionIndexPct)],
        ['Water Efficiency (kg/m3)', String(payload.waterEfficiencyKgPerM3)],
      ];
      const csv = rows.map((r) => r.join(',')).join('\n');
      const blob = new Blob([csv], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `water-footprint-report-${Date.now()}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } else {
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `water-footprint-report-${Date.now()}.json`;
      a.click();
      URL.revokeObjectURL(url);
    }
    toast.success(`Report exported (${format.toUpperCase()})`);
  };

  const handleDeleteHistory = async (id: number) => {
    try {
      await deleteCalculation(id);
      setHistory((prev) => prev.filter((item) => item.id !== id));
      toast.success('Record deleted');
    } catch {
      toast.error('Failed to delete record');
    }
  };

  const scrollToComparison = () => {
    const el = document.getElementById('comparison-matrix-card');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } else if (onSelectSection) {
      onSelectSection('crop-analysis');
    }
  };

  // Circular gauge math
  const gaugeRadius = 26;
  const gaugeCircumference = 2 * Math.PI * gaugeRadius;
  const gaugeOffset =
    gaugeCircumference - (metrics.retentionPct / 100) * gaugeCircumference;

  const bluePct = metrics.totalM3 > 0 ? (metrics.blueM3 / metrics.totalM3) * 100 : 54;
  const greenPct = metrics.totalM3 > 0 ? (metrics.greenM3 / metrics.totalM3) * 100 : 36;
  const greyPct = Math.max(0, 100 - bluePct - greenPct);

  const cardClass =
    'bg-white dark:bg-[#111824] border border-slate-200 dark:border-slate-800/90 rounded-xl shadow-sm';

  return (
    <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-5 space-y-5">
      {/* Breadcrumb + Title + Action Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">
            Dashboard / <span className="text-slate-700 dark:text-slate-300">Crop &amp; Soil Water Footprint</span>
          </p>
          <h2 className="text-2xl sm:text-[26px] font-bold tracking-tight text-slate-900 dark:text-white font-serif">
            Water Footprint Dashboard
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Tracking crop water requirements with respect to soil type and land area
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              loadHistory();
              setShowHistoryModal(true);
            }}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/20 transition-colors"
          >
            <History className="w-4 h-4 text-emerald-500" />
            History
            <span className="px-1.5 py-0.5 text-[11px] font-semibold rounded-full bg-emerald-500 text-slate-950">
              {history.length}
            </span>
          </button>

          <button
            type="button"
            onClick={scrollToComparison}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium bg-white dark:bg-[#131b26] text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700/80 hover:border-slate-300 dark:hover:border-slate-600 transition-colors"
          >
            <GitCompare className="w-4 h-4 text-slate-400" />
            Compare Crops
          </button>

          <button
            type="button"
            onClick={() => handleExportReport('json')}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium bg-white dark:bg-[#131b26] text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700/80 hover:border-slate-300 dark:hover:border-slate-600 transition-colors"
          >
            <Download className="w-4 h-4 text-slate-400" />
            Export Report
          </button>

          <button
            type="button"
            onClick={() => setShowSettingsModal(true)}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium bg-white dark:bg-[#131b26] text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700/80 hover:border-slate-300 dark:hover:border-slate-600 transition-colors"
          >
            <Settings className="w-4 h-4 text-slate-400" />
            Settings
          </button>
        </div>
      </div>

      {/* Specialized Sub-views when user clicks top nav tabs */}
      {activeSection === 'historical-records' && (
        <div className={`${cardClass} p-5`}>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                Historical Calculation Records
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Saved water footprint analyses from your account
              </p>
            </div>
            <button
              type="button"
              onClick={() => onSelectSection?.('dashboard')}
              className="text-xs font-medium text-emerald-500 hover:underline"
            >
              Back to Overview
            </button>
          </div>
          {history.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-8 text-center">
              No saved calculations yet. Click &quot;Calculate Water Footprint&quot; to record an analysis.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-xs uppercase text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="py-2.5 pr-4">Crop</th>
                    <th className="py-2.5 pr-4">Soil</th>
                    <th className="py-2.5 pr-4">Area (ha)</th>
                    <th className="py-2.5 pr-4">Total Water</th>
                    <th className="py-2.5 pr-4">Date</th>
                    <th className="py-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800/70">
                  {history.map((item: any) => (
                    <tr key={item.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30">
                      <td className="py-2.5 pr-4 font-medium text-slate-900 dark:text-slate-100">
                        {item.crop_name || item.crop?.name || 'Crop'}
                      </td>
                      <td className="py-2.5 pr-4 text-slate-600 dark:text-slate-300">
                        {item.soil_name || item.soil_type?.name || 'Soil'}
                      </td>
                      <td className="py-2.5 pr-4 text-slate-600 dark:text-slate-300">
                        {item.land_area} ha
                      </td>
                      <td className="py-2.5 pr-4 font-medium text-emerald-500">
                        {Number(item.total_water_liters || 0).toLocaleString()} L
                      </td>
                      <td className="py-2.5 pr-4 text-slate-500 dark:text-slate-400 text-xs">
                        {new Date(item.created_at).toLocaleDateString()}
                      </td>
                      <td className="py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => handleDeleteHistory(item.id)}
                          className="p-1.5 text-slate-400 hover:text-red-500 transition-colors"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {activeSection === 'reports' && (
        <div className={`${cardClass} p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4`}>
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Export Water Footprint Reports
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Download structured agronomic reports for {selectedCrop.name} ({areaInHectares} ha, {selectedSoil.name})
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => handleExportReport('csv')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-emerald-500 text-slate-950 hover:bg-emerald-400 transition-colors"
            >
              <FileSpreadsheet className="w-4 h-4" />
              Download CSV
            </button>
            <button
              type="button"
              onClick={() => handleExportReport('json')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-slate-800 text-white hover:bg-slate-700 transition-colors"
            >
              <FileJson className="w-4 h-4" />
              Download JSON
            </button>
          </div>
        </div>
      )}

      {/* Main Two-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT COLUMN: Analyser Input */}
        <form
          onSubmit={handleCalculate}
          className={`lg:col-span-4 xl:col-span-3 ${cardClass} p-5 space-y-4`}
        >
          <div className="flex items-center gap-2.5 pb-1">
            <SlidersHorizontal className="w-4 h-4 text-slate-400" />
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Analyser Input
            </h3>
          </div>

          {/* Crop Type */}
          <div className="space-y-1.5">
            <label className="flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
              <Sprout className="w-3.5 h-3.5 text-amber-400" />
              Crop Type <span className="text-red-400">*</span>
            </label>
            <select
              value={selectedCrop?.id ?? ''}
              onChange={(e) => {
                const found = crops.find((c) => c.id === Number(e.target.value));
                if (found) setSelectedCrop(found);
              }}
              className="w-full px-3 py-2.5 rounded-lg text-sm bg-slate-50 dark:bg-[#0b111a] border border-slate-200 dark:border-slate-700/80 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500"
            >
              {crops.map((crop) => (
                <option key={crop.id} value={crop.id}>
                  {crop.name}
                </option>
              ))}
            </select>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Selected: {draftCropMeta.scientific} • {draftCropMeta.requirementLabel}
            </p>
          </div>

          {/* Soil Type */}
          <div className="space-y-1.5">
            <label className="flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
              <Layers className="w-3.5 h-3.5 text-amber-500" />
              Soil Type <span className="text-red-400">*</span>
            </label>
            <select
              value={selectedSoil?.id ?? ''}
              onChange={(e) => {
                const found = soils.find((s) => s.id === Number(e.target.value));
                if (found) setSelectedSoil(found);
              }}
              className="w-full px-3 py-2.5 rounded-lg text-sm bg-slate-50 dark:bg-[#0b111a] border border-slate-200 dark:border-slate-700/80 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500"
            >
              {soils.map((soil) => (
                <option key={soil.id} value={soil.id}>
                  {soil.name}
                </option>
              ))}
            </select>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Selected: {draftSoilMeta.capacityLabel}
            </p>
          </div>

          {/* Land Area + Range Slider */}
          <div className="space-y-2">
            <label className="flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
              <Droplets className="w-3.5 h-3.5 text-emerald-400" />
              Land Area <span className="text-red-400">*</span>
            </label>
            <div className="grid grid-cols-12 gap-2">
              <input
                type="number"
                step="0.1"
                min="0.1"
                value={landAreaInput}
                onChange={(e) => setLandAreaInput(e.target.value)}
                className="col-span-6 px-3 py-2 rounded-lg text-sm bg-slate-50 dark:bg-[#0b111a] border border-slate-200 dark:border-slate-700/80 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500"
              />
              <select
                value={areaUnit}
                onChange={(e) => setAreaUnit(e.target.value as AreaUnit)}
                className="col-span-6 px-2.5 py-2 rounded-lg text-xs sm:text-sm bg-slate-50 dark:bg-[#0b111a] border border-slate-200 dark:border-slate-700/80 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500"
              >
                <option value="hectares">Hectares (ha)</option>
                <option value="acres">Acres</option>
                <option value="sqm">Sq Meters (m²)</option>
              </select>
            </div>

            <div className="pt-1">
              <input
                type="range"
                min={0.5}
                max={50}
                step={0.5}
                value={sliderHaValue}
                onChange={(e) => handleSliderChange(parseFloat(e.target.value))}
                className="w-full h-1.5 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-emerald-500"
              />
              <div className="flex justify-between text-[10px] text-slate-400 mt-1">
                <span>0</span>
                <span>10 ha</span>
                <span>20 ha</span>
                <span>30 ha</span>
                <span>40 ha</span>
                <span>50 ha</span>
              </div>
            </div>

            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {areaInHectares} ha = {areaInSqm.toLocaleString()} m² total area
            </p>
          </div>

          {/* Location + Mini Field Preview */}
          <div className="space-y-2">
            <label className="flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
              <MapPin className="w-3.5 h-3.5 text-rose-400" />
              Location <span className="text-red-400">*</span>
            </label>
            <div className="flex gap-2.5 items-stretch">
              <div className="flex-1 space-y-2">
                <input
                  type="text"
                  value={location.name}
                  onChange={(e) => setLocation({ ...location, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg text-xs sm:text-sm bg-slate-50 dark:bg-[#0b111a] border border-slate-200 dark:border-slate-700/80 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500"
                />
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={handleDetectLocation}
                    className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg text-[11px] font-medium bg-slate-100 dark:bg-[#0b111a] text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700/80 hover:border-emerald-500/50 transition-colors"
                  >
                    <Crosshair className="w-3.5 h-3.5 text-slate-400" />
                    Detect Location
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowMap(true)}
                    className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg text-[11px] font-medium bg-slate-100 dark:bg-[#0b111a] text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700/80 hover:border-emerald-500/50 transition-colors"
                  >
                    <Search className="w-3.5 h-3.5 text-slate-400" />
                    Select on Map
                  </button>
                </div>
              </div>

              {/* Mini field thumbnail */}
              <button
                type="button"
                onClick={() => setShowMap(true)}
                title="Open map selector"
                className="w-20 shrink-0 rounded-lg border border-slate-200 dark:border-slate-700/80 overflow-hidden relative bg-gradient-to-br from-emerald-900/70 via-amber-900/40 to-emerald-950 flex items-end justify-center p-1.5 hover:border-emerald-500/60 transition-colors"
              >
                <svg
                  viewBox="0 0 80 80"
                  className="absolute inset-0 w-full h-full opacity-75"
                  aria-hidden="true"
                >
                  <rect width="80" height="80" fill="#2c3e2d" />
                  <path d="M0 24 L80 18 L80 55 L0 60 Z" fill="#3a4f38" />
                  <polygon
                    points="18,16 62,14 66,58 14,56"
                    fill="rgba(16,185,129,0.28)"
                    stroke="#34d399"
                    strokeWidth="2"
                  />
                </svg>
                <span className="relative z-10 text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-950/80 text-emerald-300 border border-emerald-500/30">
                  {areaInHectares} ha
                </span>
              </button>
            </div>
            {weatherLoading ? (
              <p className="text-[10px] text-slate-400">Syncing local climate data...</p>
            ) : weather ? (
              <p className="text-[10px] text-slate-400">
                Live climate: {weather.temperature}°C • {weather.humidity}% humidity • {weather.precipitation} mm rain
              </p>
            ) : null}
          </div>

          {/* Calculate CTA */}
          <div className="space-y-1.5">
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-60 shadow-lg shadow-emerald-500/15"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Calculating...
                </>
              ) : (
                <>
                  <Calculator className="w-4 h-4" />
                  Calculate Water Footprint
                </>
              )}
            </button>
            {hasPendingChanges && (
              <p className="text-[11px] text-amber-500 dark:text-amber-400 text-center">
                Inputs changed — click Calculate Water Footprint to update results
              </p>
            )}
          </div>

          {/* Live Summary Box */}
          <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-[#0b111a] border border-slate-200 dark:border-slate-800 space-y-1">
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
              Calculation Summary:
            </p>
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              {appliedCrop.name} requires ~{metrics.perHaM3.toLocaleString()} m³/ha in{' '}
              {appliedSoil.name} soil. Total water needed:{' '}
              <span className="font-semibold text-slate-900 dark:text-slate-200">
                {metrics.totalM3.toLocaleString()} m³
              </span>{' '}
              across {appliedAreaHa} ha.
            </p>
          </div>
        </form>

        {/* RIGHT COLUMN: Analytics & Visualizations */}
        <div className="lg:col-span-8 xl:col-span-9 space-y-5">
          {/* ROW 1: 4 KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {/* KPI 1: Total Water Footprint */}
            <div className={`${cardClass} p-4 flex flex-col justify-between`}>
              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-300">
                  Total Water Footprint
                </p>
                <p className="text-2xl sm:text-[26px] font-bold text-slate-900 dark:text-white mt-1.5 tracking-tight">
                  {metrics.totalM3.toLocaleString()} m³
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  {metrics.perHaM3.toLocaleString()} m³/ha crop cycle total
                </p>
              </div>
              <div className="mt-3">
                <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-medium bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25">
                  {metrics.regionalAvgDelta <= 0
                    ? `${metrics.regionalAvgDelta}% vs regional avg (${appliedSoil.name})`
                    : `+${metrics.regionalAvgDelta}% vs regional avg`}
                </span>
              </div>
            </div>

            {/* KPI 2: Water Footprint Breakdown */}
            <div className={`${cardClass} p-4 flex flex-col justify-between`}>
              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-300">
                  Water Footprint Breakdown
                </p>
                {/* Segmented Horizontal Bar */}
                <div className="mt-3.5 h-5 w-full rounded-md overflow-hidden flex bg-slate-200 dark:bg-slate-800 gap-0.5">
                  <div
                    style={{ width: `${bluePct}%` }}
                    className="bg-blue-500 h-full transition-all duration-500"
                    title={`Blue Water: ${metrics.blueM3.toLocaleString()} m³`}
                  />
                  <div
                    style={{ width: `${greenPct}%` }}
                    className="bg-emerald-500 h-full transition-all duration-500"
                    title={`Green Water: ${metrics.greenM3.toLocaleString()} m³`}
                  />
                  <div
                    style={{ width: `${greyPct}%` }}
                    className="bg-slate-400 dark:bg-slate-500 h-full transition-all duration-500"
                    title={`Grey Water: ${metrics.greyM3.toLocaleString()} m³`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 mt-3.5 text-[11px]">
                <div>
                  <div className="flex items-center gap-1 text-slate-500 dark:text-slate-400">
                    <span className="w-2 h-2 rounded-full bg-blue-500 shrink-0" />
                    <span className="truncate">Blue Water</span>
                  </div>
                  <p className="font-semibold text-slate-900 dark:text-slate-200 mt-0.5">
                    {metrics.blueM3.toLocaleString()} m³
                  </p>
                </div>
                <div>
                  <div className="flex items-center gap-1 text-slate-500 dark:text-slate-400">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                    <span className="truncate">Green Water</span>
                  </div>
                  <p className="font-semibold text-slate-900 dark:text-slate-200 mt-0.5">
                    {metrics.greenM3.toLocaleString()} m³
                  </p>
                </div>
                <div>
                  <div className="flex items-center gap-1 text-slate-500 dark:text-slate-400">
                    <span className="w-2 h-2 rounded-full bg-slate-400 shrink-0" />
                    <span className="truncate">Grey Water</span>
                  </div>
                  <p className="font-semibold text-slate-900 dark:text-slate-200 mt-0.5">
                    {metrics.greyM3.toLocaleString()} m³
                  </p>
                </div>
              </div>
            </div>

            {/* KPI 3: Soil Water Retention Index */}
            <div className={`${cardClass} p-4 flex items-center justify-between gap-3`}>
              <div className="min-w-0">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-300">
                  Soil Water Retention Index
                </p>
                <div className="flex items-baseline gap-1.5 mt-1.5">
                  <span className="text-2xl sm:text-[26px] font-bold text-slate-900 dark:text-white">
                    {metrics.retentionPct}%
                  </span>
                  <span className="text-xs font-medium text-emerald-500">
                    / {metrics.retentionStatus}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                  {appliedSoil.name}: {metrics.soilMeta.capacityLabel}
                </p>
              </div>

              {/* Circular Progress Ring */}
              <div className="relative w-16 h-16 shrink-0 flex items-center justify-center">
                <svg className="w-16 h-16 -rotate-90" viewBox="0 0 64 64">
                  <circle
                    cx="32"
                    cy="32"
                    r={gaugeRadius}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="6"
                    className="text-slate-200 dark:text-slate-800"
                  />
                  <circle
                    cx="32"
                    cy="32"
                    r={gaugeRadius}
                    fill="none"
                    stroke="#10b981"
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeDasharray={gaugeCircumference}
                    strokeDashoffset={gaugeOffset}
                    className="transition-all duration-700"
                  />
                </svg>
              </div>
            </div>

            {/* KPI 4: Water Efficiency Index */}
            <div className={`${cardClass} p-4 flex flex-col justify-between`}>
              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-300">
                  Water Efficiency Index
                </p>
                <p className="text-2xl sm:text-[26px] font-bold text-slate-900 dark:text-white mt-1.5 tracking-tight">
                  {metrics.efficiencyKgPerM3} kg / m³
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Est. Yield: {metrics.estYieldTons.toLocaleString()} Metric Tons
                </p>
              </div>
              <div className="mt-3">
                <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-medium bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25">
                  {metrics.efficiencyKgPerM3 >= 0.65
                    ? 'Optimal Efficiency • Tier A'
                    : 'Standard Efficiency • Tier B'}
                </span>
              </div>
            </div>
          </div>

          {/* ROW 2: Growth Stages Area Chart + Soil Type Bar Chart */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            {/* Left Chart: Water Requirement Over Growth Stages */}
            <div className={`${cardClass} p-4 sm:p-5`}>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Water Requirement Over Growth Stages (m³/ha/day)
                </h3>
                <span className="text-[11px] text-slate-400">{metrics.cropMeta.days} Days Cycle</span>
              </div>

              <div className="h-[220px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={growthStageData} margin={{ top: 18, right: 14, left: -12, bottom: 5 }}>
                    <defs>
                      <linearGradient id="growthGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                    <XAxis
                      dataKey="day"
                      stroke="#64748b"
                      tick={{ fontSize: 11, fill: '#94a3b8' }}
                      label={{ value: 'Days', position: 'insideBottom', offset: -2, fill: '#64748b', fontSize: 11 }}
                    />
                    <YAxis
                      stroke="#64748b"
                      tick={{ fontSize: 11, fill: '#94a3b8' }}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0f172a',
                        border: '1px solid #334155',
                        borderRadius: '8px',
                        fontSize: '12px',
                        color: '#f8fafc',
                      }}
                      formatter={(value: any) => [`${value} m³/ha/day`, 'Water Demand']}
                      labelFormatter={(label, payload) => {
                        const row = payload?.[0]?.payload;
                        return row ? `${row.stage} (${row.range}) • Day ${label}` : `Day ${label}`;
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="value"
                      stroke="#10b981"
                      strokeWidth={2.5}
                      fill="url(#growthGradient)"
                      dot={{ r: 3.5, fill: '#10b981', stroke: '#0f172a', strokeWidth: 1.5 }}
                      activeDot={{ r: 5, fill: '#34d399' }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              {/* Compact Growth Stage Chips */}
              <div className="grid grid-cols-5 gap-1.5 mt-2 text-center">
                {[
                  { name: 'Initial', val: growthStageData[1].value },
                  { name: 'Vegetative', val: growthStageData[2].value },
                  { name: 'Flowering', val: growthStageData[3].value, peak: true },
                  { name: 'Yield Form.', val: growthStageData[4].value },
                  { name: 'Ripening', val: growthStageData[6].value },
                ].map((s) => (
                  <div
                    key={s.name}
                    className={`px-1.5 py-1 rounded-md border text-[10px] ${
                      s.peak
                        ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                        : 'bg-slate-50 dark:bg-[#0b111a] border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    <p className="font-medium truncate">{s.name}</p>
                    <p className="font-semibold text-slate-900 dark:text-slate-200">{s.val} m³</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Right Chart: Water Footprint by Soil Type */}
            <div className={`${cardClass} p-4 sm:p-5`}>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Water Footprint by Soil Type for {appliedCrop.name.split(' ')[0]} (m³/ha)
                </h3>
                <span className="inline-flex items-center gap-1 text-[11px] text-emerald-400">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {appliedSoil.name}
                </span>
              </div>

              <div className="h-[255px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={soilComparisonData} margin={{ top: 22, right: 10, left: -8, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                    <XAxis
                      dataKey="displayName"
                      stroke="#64748b"
                      tick={{ fontSize: 11, fill: '#94a3b8' }}
                    />
                    <YAxis
                      stroke="#64748b"
                      tick={{ fontSize: 11, fill: '#94a3b8' }}
                      tickFormatter={(v) => v.toLocaleString()}
                    />
                    <Tooltip
                      cursor={{ fill: 'rgba(148, 163, 184, 0.08)' }}
                      contentStyle={{
                        backgroundColor: '#0f172a',
                        border: '1px solid #334155',
                        borderRadius: '8px',
                        fontSize: '12px',
                        color: '#f8fafc',
                      }}
                      formatter={(value: any) => [`${Number(value).toLocaleString()} m³/ha`, 'Footprint']}
                    />
                    <Bar dataKey="value" radius={[6, 6, 0, 0]} maxBarSize={54}>
                      {soilComparisonData.map((entry) => (
                        <Cell
                          key={entry.id}
                          fill={entry.isSelected ? '#10b981' : '#475569'}
                          className="cursor-pointer transition-opacity hover:opacity-90"
                          onClick={() => {
                            const found = soils.find((s) => s.id === entry.id);
                            if (found) setSelectedSoil(found);
                          }}
                        />
                      ))}
                      <LabelList
                        dataKey="value"
                        position="top"
                        formatter={(val: any) => Number(val).toLocaleString()}
                        style={{ fill: '#cbd5e1', fontSize: 11, fontWeight: 600 }}
                      />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* ROW 3: Crop Comparison Matrix + Field Soil Moisture Heatmap */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            {/* Left Bottom: Crop Water Footprint Comparison Matrix */}
            <div id="comparison-matrix-card" className={`${cardClass} p-4 sm:p-5`}>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-3">
                Crop Water Footprint Comparison Matrix ({appliedAreaHa} ha)
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-[13px]">
                  <thead className="text-[11px] uppercase text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      <th className="py-2 pr-3 font-medium">Crop</th>
                      <th className="py-2 pr-3 font-medium">Soil Type</th>
                      <th className="py-2 pr-3 font-medium">Water Footprint</th>
                      <th className="py-2 pr-3 font-medium">Total Water Needed</th>
                      <th className="py-2 text-right font-medium">Water Risk</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800/70">
                    {comparisonMatrixRows.map((row) => {
                      const isCurrent = row.crop.id === selectedCrop.id;
                      const riskClasses =
                        row.risk === 'Low Risk'
                          ? 'bg-emerald-500/15 text-emerald-500 border-emerald-500/30'
                          : row.risk === 'Moderate'
                            ? 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                            : 'bg-rose-500/15 text-rose-400 border-rose-500/30';
                      return (
                        <tr
                          key={row.crop.id}
                          onClick={() => setSelectedCrop(row.crop)}
                          className={`cursor-pointer transition-colors ${
                            isCurrent
                              ? 'bg-emerald-500/5'
                              : 'hover:bg-slate-50 dark:hover:bg-slate-800/30'
                          }`}
                        >
                          <td className="py-2.5 pr-3 font-medium text-slate-900 dark:text-slate-100">
                            {row.crop.name}
                          </td>
                          <td className="py-2.5 pr-3 text-slate-600 dark:text-slate-300">
                            {row.soilName}
                          </td>
                          <td className="py-2.5 pr-3 text-slate-700 dark:text-slate-200">
                            {row.perHa.toLocaleString()} m³/ha
                          </td>
                          <td className="py-2.5 pr-3 font-medium text-slate-900 dark:text-slate-100">
                            {row.totalNeeded.toLocaleString()} m³
                          </td>
                          <td className="py-2.5 text-right">
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium border ${riskClasses}`}
                            >
                              {row.risk}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Right Bottom: Field Water Footprint & Soil Moisture Heatmap */}
            <div className={`${cardClass} p-4 sm:p-5 flex flex-col`}>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Field Water Footprint &amp; Soil Moisture Heatmap ({appliedAreaHa} ha)
                </h3>
                <button
                  type="button"
                  onClick={() => setShowMap(true)}
                  className="text-[11px] text-emerald-400 hover:underline"
                >
                  Open Interactive Map
                </button>
              </div>

              <div
                onClick={() => setShowMap(true)}
                className="relative flex-1 min-h-[200px] rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 cursor-pointer group"
              >
                {/* Satellite-style agricultural grid & moisture contour SVG */}
                <svg
                  viewBox="0 0 600 260"
                  preserveAspectRatio="xMidYMid slice"
                  className="w-full h-full block"
                >
                  {/* Agricultural land parcels background */}
                  <rect width="600" height="260" fill="#46533e" />
                  <rect x="0" y="0" width="140" height="120" fill="#596449" />
                  <rect x="145" y="0" width="150" height="90" fill="#6f654b" />
                  <rect x="300" y="0" width="180" height="130" fill="#495b3c" />
                  <rect x="485" y="0" width="115" height="140" fill="#615a46" />
                  <rect x="0" y="125" width="150" height="135" fill="#695e48" />
                  <rect x="155" y="160" width="180" height="100" fill="#4f5f42" />
                  <rect x="340" y="150" width="260" height="110" fill="#5c694a" />

                  {/* Field Plot Highlight Polygon */}
                  <polygon
                    points="220,24 445,24 468,165 405,215 245,215 195,125"
                    fill="#10b981"
                    fillOpacity="0.32"
                    stroke="#34d399"
                    strokeWidth="2.5"
                  />

                  {/* Moisture Heatmap Contour Zones */}
                  <path
                    d="M250,60 C310,38 390,48 415,105 C430,150 375,195 305,190 C245,185 215,120 250,60 Z"
                    fill="#0d9488"
                    fillOpacity="0.55"
                  />
                  <path
                    d="M275,85 C315,70 365,80 375,120 C380,155 340,175 295,168 C260,162 250,112 275,85 Z"
                    fill="#2563eb"
                    fillOpacity="0.55"
                  />
                  <path
                    d="M300,105 C325,98 345,112 342,135 C338,152 315,155 298,142 C288,132 290,112 300,105 Z"
                    fill="#1d4ed8"
                    fillOpacity="0.65"
                  />
                  <path
                    d="M405,140 C430,130 455,145 450,175 C440,198 410,205 395,185 C385,170 392,148 405,140 Z"
                    fill="#f59e0b"
                    fillOpacity="0.45"
                  />
                </svg>

                {/* Legend Overlay (Top Right) */}
                <div className="absolute top-2.5 right-2.5 bg-slate-950/85 backdrop-blur-md border border-slate-700/70 rounded-lg p-2.5 text-[10px] text-slate-200 space-y-1">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm bg-blue-500" />
                    <span>High Retention</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm bg-emerald-400" />
                    <span>Optimal Moisture</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm bg-teal-400" />
                    <span>Moderate</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm bg-amber-400" />
                    <span>Dry / High Irrigation</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm border border-emerald-400" />
                    <span>Field Boundary</span>
                  </div>
                </div>

                {/* Scale Bar (Bottom Left) */}
                <div className="absolute bottom-2.5 left-2.5 bg-slate-950/80 border border-slate-700/70 rounded px-2 py-0.5 text-[10px] text-slate-200 flex items-center gap-1.5">
                  <span>50 m</span>
                  <span className="w-8 h-0.5 bg-white inline-block" />
                </div>

                {/* Coordinates (Bottom Right) */}
                <div className="absolute bottom-2.5 right-2.5 bg-slate-950/80 border border-slate-700/70 rounded px-2 py-0.5 text-[10px] text-slate-200">
                  {Math.abs(location.lat).toFixed(2)}° {location.lat >= 0 ? 'N' : 'S'},{' '}
                  {Math.abs(location.lon).toFixed(2)}° {location.lon >= 0 ? 'E' : 'W'}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Map Selector Modal */}
      {showMap && (
        <MapSelector
          onSelect={(lat, lon, name) => {
            setLocation({ lat, lon, name });
            setShowMap(false);
            toast.success(`Location updated to ${name}`);
          }}
          onClose={() => setShowMap(false)}
          initialLat={location.lat}
          initialLon={location.lon}
        />
      )}

      {/* History Modal */}
      {showHistoryModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-[#111824] border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-2xl max-h-[80vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <History className="w-5 h-5 text-emerald-500" />
                <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                  Calculation History ({history.length})
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowHistoryModal(false)}
                className="text-slate-400 hover:text-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto space-y-2.5">
              {history.length === 0 ? (
                <p className="text-sm text-slate-500 dark:text-slate-400 text-center py-8">
                  No calculation history found yet.
                </p>
              ) : (
                history.map((item: any) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 dark:bg-[#0b111a] border border-slate-200 dark:border-slate-800"
                  >
                    <div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">
                        {item.crop_name || 'Crop'} • {item.soil_name || 'Soil'}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {item.land_area} ha • {Number(item.total_water_liters || 0).toLocaleString()} L •{' '}
                        {new Date(item.created_at).toLocaleString()}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteHistory(item.id)}
                      className="p-2 text-slate-400 hover:text-red-500 transition-colors"
                      title="Delete record"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Settings Modal */}
      {showSettingsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-[#111824] border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Settings className="w-5 h-5 text-emerald-500" />
                <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                  Analyser Settings
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowSettingsModal(false)}
                className="text-slate-400 hover:text-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Irrigation Method
                </label>
                <select
                  value={irrigationMethod}
                  onChange={(e) => setIrrigationMethod(e.target.value as IrrigationMethod)}
                  className="w-full px-3 py-2 rounded-lg text-sm bg-slate-50 dark:bg-[#0b111a] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                >
                  <option value="drip">Drip Irrigation (Highest Efficiency)</option>
                  <option value="sprinkler">Sprinkler System (+8% water)</option>
                  <option value="flood">Surface / Flood Irrigation (+18% water)</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Default Area Unit
                </label>
                <select
                  value={areaUnit}
                  onChange={(e) => setAreaUnit(e.target.value as AreaUnit)}
                  className="w-full px-3 py-2 rounded-lg text-sm bg-slate-50 dark:bg-[#0b111a] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                >
                  <option value="hectares">Hectares (ha)</option>
                  <option value="acres">Acres</option>
                  <option value="sqm">Square Meters (m²)</option>
                </select>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowSettingsModal(false);
                  toast.success('Settings applied');
                }}
                className="w-full py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-sm transition-colors"
              >
                Save Preferences
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
