import React from 'react';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  RadialBarChart,
  RadialBar,
} from 'recharts';
import { motion } from 'framer-motion';
import { Droplets, Sun, TrendingUp, AlertTriangle, CheckCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';

interface ChartDataPoint {
  name: string;
  value: number;
  [key: string]: any;
}

interface WaterBreakdownData {
  uptake: number;
  evaporation: number;
  runoff: number;
  total: number;
}

interface WeatherDataPoint {
  time: string;
  temperature: number;
  humidity: number;
  precipitation: number;
  windSpeed: number;
}

interface ChartContainerProps {
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

export function ChartContainer({ title, subtitle, icon, children, className = '' }: ChartContainerProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className={`bg-white/70 dark:bg-stone-900/70 backdrop-blur-xl rounded-2xl border border-stone-200 dark:border-stone-800 p-6 transition-colors duration-300 ${className}`}
    >
      <div className="flex items-center gap-3 mb-6">
        {icon && <div className="p-2 bg-emerald-100 dark:bg-emerald-900/50 rounded-xl text-emerald-600 dark:text-emerald-400">{icon}</div>}
        <div>
          <h3 className="text-lg font-semibold text-stone-800 dark:text-stone-100">{title}</h3>
          {subtitle && <p className="text-sm text-stone-500 dark:text-stone-400">{subtitle}</p>}
        </div>
      </div>
      <div className="h-64 w-full">{children}</div>
    </motion.div>
  );
}

export function WaterBreakdownChart({ data }: { data: WaterBreakdownData }) {
  const { t } = useTranslation();
  const chartData = [
    { name: t('water_uptake') || 'Plant Uptake', value: data.uptake, color: '#10b981' },
    { name: t('water_evaporation') || 'Evaporation', value: data.evaporation, color: '#3b82f6' },
    { name: t('water_runoff') || 'Runoff', value: data.runoff, color: '#f59e0b' },
  ];

  return (
    <ChartContainer
      title={t('water_breakdown') || 'Water Breakdown'}
      subtitle={t('distribution_of_water_usage') || 'Distribution of water usage'}
      icon={<Droplets className="w-5 h-5" />}
    >
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={chartData}
            cx="50%"
            cy="50%"
            innerRadius={60}
            outerRadius={100}
            paddingAngle={2}
            dataKey="value"
            nameKey="name"
            label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
            labelLine={false}
            activeShape={<Pie activeShape />}
          >
            {chartData.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.color} />
            ))}
          </Pie>
          <Tooltip
            contentStyle={{
              backgroundColor: '#1c1917',
              border: '1px solid #44403c',
              borderRadius: '12px',
              boxShadow: '0 10px 40px rgba(0,0,0,0.3)',
            }}
            formatter={(value: number) => [`${value.toLocaleString()} L`, '']}
            labelFormatter={(name: string) => name}
          />
          <Legend
            layout="vertical"
            align="right"
            verticalAlign="middle"
            iconType="circle"
            iconSize={10}
            wrapperStyle={{ paddingTop: 20 }}
          />
        </PieChart>
      </ResponsiveContainer>
    </ChartContainer>
  );
}

export function WaterUsageTrendChart({ data }: { data: ChartDataPoint[] }) {
  const { t } = useTranslation();

  return (
    <ChartContainer
      title={t('water_usage_trend') || 'Water Usage Trend'}
      subtitle={t('daily_water_consumption_over_time') || 'Daily water consumption over time'}
      icon={<TrendingUp className="w-5 h-5" />}
    >
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="colorWater" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#10b981" stopOpacity={0.4} />
              <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" vertical={false} />
          <XAxis
            dataKey="name"
            tick={{ fill: '#78716c', fontSize: 12 }}
            axisLine={{ stroke: '#e7e5e4' }}
            tickLine={false}
          />
          <YAxis
            tick={{ fill: '#78716c', fontSize: 12 }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(value) => `${(value / 1000).toFixed(0)}k`}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: '#1c1917',
              border: '1px solid #44403c',
              borderRadius: '12px',
              boxShadow: '0 10px 40px rgba(0,0,0,0.3)',
            }}
            formatter={(value: number) => [`${value.toLocaleString()} L`, '']}
            labelFormatter={(name: string) => name}
          />
          <Area
            type="monotone"
            dataKey="value"
            stroke="#10b981"
            strokeWidth={2}
            fillOpacity={1}
            fill="url(#colorWater)"
            animationDuration={1000}
          />
        </AreaChart>
      </ResponsiveContainer>
    </ChartContainer>
  );
}

export function IrrigationEfficiencyGauge({ efficiency }: { efficiency: number }) {
  const { t } = useTranslation();

  const getEfficiencyColor = (value: number) => {
    if (value >= 80) return '#10b981';
    if (value >= 60) return '#f59e0b';
    return '#ef4444';
  };

  return (
    <ChartContainer
      title={t('irrigation_efficiency') || 'Irrigation Efficiency'}
      subtitle={t('water_delivery_effectiveness') || 'Water delivery effectiveness'}
      icon={<Droplets className="w-5 h-5" />}
    >
      <ResponsiveContainer width="100%" height="100%">
        <RadialBarChart cx="50%" cy="50%" innerRadius="60%" outerRadius="90%" data={[{ value: efficiency }]}>
          <RadialBar
            minAngle={-90}
            dataKey="value"
            background={{ fill: '#e7e5e4', radius: '100%' }}
            fill={getEfficiencyColor(efficiency)}
            cornerRadius={6}
            label={({ value }) => `${Number(value).toFixed(0)}%`}
          />
        </RadialBarChart>
      </ResponsiveContainer>
    </ChartContainer>
  );
}

export function WeatherChart({ data }: { data: WeatherDataPoint[] }) {
  const { t } = useTranslation();

  return (
    <ChartContainer
      title={t('weather_forecast') || 'Weather Forecast'}
      subtitle={t('next_7_days_forecast') || 'Next 7 days forecast'}
      icon={<Sun className="w-5 h-5" />}
    >
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
          <XAxis
            dataKey="time"
            tick={{ fill: '#78716c', fontSize: 11 }}
            axisLine={{ stroke: '#e7e5e4' }}
            tickLine={false}
          />
          <YAxis
            tick={{ fill: '#78716c', fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(value) => `${value}°`}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: '#1c1917',
              border: '1px solid #44403c',
              borderRadius: '12px',
              boxShadow: '0 10px 40px rgba(0,0,0,0.3)',
            }}
            formatter={(value: number, name: string) => {
              if (name === 'temperature') return [`${value}°C`, ''];
              if (name === 'humidity') return [`${value}%`, ''];
              if (name === 'windSpeed') return [`${value} km/h`, ''];
              return [`${value} mm`, ''];
            }}
            labelFormatter={(name: string) => name}
          />
          <Legend wrapperStyle={{ paddingTop: 10 }} />
          <Line
            yAxisId="left"
            type="monotone"
            dataKey="temperature"
            name={t('temperature') || 'Temperature (°C)'}
            stroke="#ef4444"
            strokeWidth={2}
            dot={{ fill: '#ef4444', strokeWidth: 2, r: 4 }}
            activeDot={{ r: 6, strokeWidth: 2 }}
            animationDuration={800}
          />
          <Line
            yAxisId="right"
            type="monotone"
            dataKey="humidity"
            name={t('humidity') || 'Humidity (%)'}
            stroke="#3b82f6"
            strokeWidth={2}
            dot={{ fill: '#3b82f6', strokeWidth: 2, r: 4 }}
            activeDot={{ r: 6, strokeWidth: 2 }}
            animationDuration={800}
          />
        </LineChart>
      </ResponsiveContainer>
    </ChartContainer>
  );
}

export function ComparisonChart({ data }: { data: ChartDataPoint[] }) {
  const { t } = useTranslation();

  return (
    <ChartContainer
      title={t('crop_comparison') || 'Crop Comparison'}
      subtitle={t('water_requirements_by_crop_type') || 'Water requirements by crop type'}
      icon={<Droplets className="w-5 h-5" />}
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" vertical={false} />
          <XAxis
            dataKey="name"
            type="category"
            tick={{ fill: '#78716c', fontSize: 12 }}
            axisLine={{ stroke: '#e7e5e4' }}
            tickLine={false}
          />
          <YAxis
            tick={{ fill: '#78716c', fontSize: 12 }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(value) => `${(value / 1000).toFixed(0)}k`}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: '#1c1917',
              border: '1px solid #44403c',
              borderRadius: '12px',
              boxShadow: '0 10px 40px rgba(0,0,0,0.3)',
            }}
            formatter={(value: number) => [`${value.toLocaleString()} L`, '']}
          />
          <Bar
            dataKey="value"
            name={t('water_required') || 'Water Required'}
            radius={[6, 6, 0, 0]}
            fill="#10b981"
            barSize={40}
          />
        </BarChart>
      </ResponsiveContainer>
    </ChartContainer>
  );
}

export function SoilMoistureChart({ moisture, fieldCapacity, wiltingPoint }: { moisture: number; fieldCapacity: number; wiltingPoint: number }) {
  const { t } = useTranslation();

  const availableWater = ((moisture - wiltingPoint) / (fieldCapacity - wiltingPoint)) * 100;
  const isStressed = availableWater < 30;

  return (
    <ChartContainer
      title={t('soil_moisture') || 'Soil Moisture Status'}
      subtitle={t('available_water_for_plants') || 'Available water for plants'}
      icon={isStressed ? <AlertTriangle className="w-5 h-5 text-amber-500" /> : <CheckCircle className="w-5 h-5 text-emerald-500" />}
    >
      <div className="h-full flex flex-col items-center justify-center gap-4">
        <div className="relative w-full max-w-xs">
          <div className="h-8 bg-stone-200 dark:bg-stone-700 rounded-full overflow-hidden relative">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${Math.min(100, Math.max(0, availableWater))}%` }}
              transition={{ duration: 1.5, type: 'spring', stiffness: 100 }}
              className={`h-full rounded-full transition-colors ${
                availableWater < 30 ? 'bg-red-500' : availableWater < 60 ? 'bg-amber-500' : 'bg-emerald-500'
              }`}
            />
          </div>
          <div className="flex justify-between text-xs text-stone-500 dark:text-stone-400 mt-2">
            <span>{t('wilting_point') || 'Wilting Point'}</span>
            <span>{t('field_capacity') || 'Field Capacity'}</span>
          </div>
        </div>
        <div className="text-center">
          <motion.div
            initial={{ scale: 0.5 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.5, type: 'spring', stiffness: 200 }}
            className="text-4xl font-bold text-stone-800 dark:text-stone-100"
          >
            {availableWater.toFixed(0)}%
          </motion.div>
          <p className="text-stone-500 dark:text-stone-400 mt-1">
            {availableWater < 30
              ? (t('water_stress_detected') || 'Water stress detected - irrigation needed')
              : availableWater < 60
              ? (t('moderate_moisture') || 'Moderate moisture - monitor closely')
              : (t('optimal_moisture') || 'Optimal moisture level')}
          </p>
        </div>
      </div>
    </ChartContainer>
  );
}

export function StatsGrid({ stats }: { stats: Array<{ label: string; value: string | number; icon: React.ReactNode; trend?: string; trendUp?: boolean; color?: string }> }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {stats.map((stat, index) => (
        <motion.div
          key={stat.label}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: index * 0.1 }}
          className="bg-white/70 dark:bg-stone-900/70 backdrop-blur-xl rounded-2xl border border-stone-200 dark:border-stone-800 p-6 transition-colors duration-300 hover:border-emerald-200 dark:hover:border-emerald-800"
        >
          <div className="flex items-start justify-between">
            <div className="p-3 bg-emerald-100 dark:bg-emerald-900/50 rounded-xl text-emerald-600 dark:text-emerald-400">
              {stat.icon}
            </div>
            {stat.trend && (
              <motion.span
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.3, type: 'spring' }}
                className={`flex items-center gap-1 text-sm font-medium ${stat.trendUp ? 'text-emerald-600' : 'text-red-600'}`}
              >
                <TrendingUp className={`w-3 h-3 ${!stat.trendUp && 'rotate-180'}`} />
                {stat.trend}
              </motion.span>
            )}
          </div>
          <div className="mt-4">
            <motion.span
              initial={{ scale: 0.5 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
              className="text-3xl font-bold text-stone-800 dark:text-stone-100"
            >
              {stat.value}
            </motion.span>
            <p className="text-sm text-stone-500 dark:text-stone-400 mt-1">{stat.label}</p>
          </div>
        </motion.div>
      ))}
    </div>
  );
}

export default StatsGrid;