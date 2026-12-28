import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RTooltip, ResponsiveContainer } from 'recharts';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { getMonthName, getDaysInMonth } from '@/lib/goalUtils';

const fmt = (n, d = 0) => (n || 0).toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d });
const COLORS = ['#00F0FF', '#f97316', '#10b981', '#a855f7', '#eab308', '#ef4444'];

const METRICS = [
  { key: 'fuel',       label: 'Combustível',  saleKey: 'fuel_sale',       unit: 'L',   accent: '#3b82f6' },
  { key: 'additives',  label: 'Aditivos',     saleKey: 'additives_sale',  unit: 'un',  accent: '#f97316' },
  { key: 'arla',       label: 'ARLA',         saleKey: 'arla_sale',       unit: 'L',   accent: '#eab308' },
  { key: 'aggregates', label: 'Agregados',    saleKey: 'aggregates_sale', unit: 'un',  accent: '#a855f7' },
  { key: 'profit',     label: 'Lucro Bruto',  saleKey: 'gross_profit',    unit: 'R$',  accent: '#10b981' },
];

export default function StationComparison() {
  const now = new Date();
  const month = now.getMonth() + 1;
  const year = now.getFullYear();
  const daysInMonth = getDaysInMonth(month, year);
  const [metricIdx, setMetricIdx] = useState(0);
  const metric = METRICS[metricIdx];

  const { data: stations = [], isLoading: stationsLoading } = useQuery({
    queryKey: ['stations'],
    queryFn: () => base44.entities.Station.filter({ active: true }, 'name')
  });

  const { data: sales = [], isLoading: salesLoading } = useQuery({
    queryKey: ['all-sales-compare', month, year],
    queryFn: () => base44.entities.DailySale.filter({ month, year })
  });

  const isLoading = stationsLoading || salesLoading;

  // Daily line data for the selected metric
  const lineData = useMemo(() => {
    const byDay = {};
    sales.forEach(s => {
      if (!s.station_id) return;
      const day = s.date.split('-')[2];
      if (!byDay[day]) byDay[day] = {};
      byDay[day][s.station_id] = (byDay[day][s.station_id] || 0) + (s[metric.saleKey] || 0);
    });

    const todayStr = now.toISOString().split('T')[0];
    return Array.from({ length: daysInMonth }, (_, i) => {
      const day = String(i + 1).padStart(2, '0');
      const dateStr = `${year}-${String(month).padStart(2, '0')}-${day}`;
      if (dateStr > todayStr) return null;
      const row = { day };
      stations.forEach(st => {
        row[st.name] = byDay[day]?.[st.id] || null;
      });
      return row;
    }).filter(Boolean);
  }, [sales, stations, daysInMonth, month, year, now, metric.saleKey]);

  // Totals per station for the selected metric
  const stationTotals = useMemo(() => {
    const map = {};
    sales.forEach(s => {
      if (!s.station_id) return;
      if (!map[s.station_id]) map[s.station_id] = 0;
      map[s.station_id] += s[metric.saleKey] || 0;
    });
    return stations.map((st, i) => ({
      name: st.name,
      total: Math.round(map[st.id] || 0),
      color: COLORS[i % COLORS.length],
    }));
  }, [sales, stations, metric.saleKey]);

  const hasData = stationTotals.some(s => s.total > 0);

  if (isLoading) return <Skeleton className="h-48 rounded-2xl mb-6" />;
  if (stations.length === 0 || !hasData) return null;

  const tickFormatter = metric.unit === 'R$'
    ? v => `${(v / 1000).toFixed(0)}k`
    : metric.unit === 'L'
    ? v => `${v}L`
    : v => `${v}`;

  return (
    <div className="w-full mb-6">
      <div className="rounded-2xl p-5" style={{ background: 'hsl(var(--surface-2))', border: '1px solid hsl(var(--surface-border))' }}>
        {/* Header with metric switcher */}
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">
            Comparativo da Rede — {getMonthName(month)} {year}
          </h3>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setMetricIdx(i => (i - 1 + METRICS.length) % METRICS.length)}
              className="p-1 rounded-lg transition-colors hover:bg-white/5 text-muted-foreground hover:text-foreground"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-xs font-black uppercase tracking-wider whitespace-nowrap" style={{ color: metric.accent, minWidth: 90, textAlign: 'center' }}>
              {metric.label}
            </span>
            <button
              onClick={() => setMetricIdx(i => (i + 1) % METRICS.length)}
              className="p-1 rounded-lg transition-colors hover:bg-white/5 text-muted-foreground hover:text-foreground"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Line chart */}
        <ResponsiveContainer width="100%" height={200}>
          <LineChart data={lineData} margin={{ top: 5, right: 10, bottom: 0, left: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--surface-border))" vertical={false} />
            <XAxis dataKey="day" tick={{ fontSize: 9, fill: 'hsl(var(--text-muted))' }} axisLine={false} tickLine={false} interval={1} />
            <YAxis tick={{ fontSize: 9, fill: 'hsl(var(--text-muted))' }} axisLine={false} tickLine={false} width={45} tickFormatter={tickFormatter} />
            <RTooltip content={({ active, payload, label }) => {
              if (!active || !payload?.length) return null;
              const sorted = payload.filter(p => p.value != null).sort((a, b) => b.value - a.value);
              return (
                <div className="rounded-xl p-3 text-xs" style={{ background: 'hsl(var(--surface-3))', border: '1px solid hsl(220 20% 20%)' }}>
                  <p className="font-bold text-foreground mb-1.5">Dia {label}</p>
                  {sorted.map((p, i) => (
                    <p key={i} className="flex items-center gap-1.5" style={{ color: p.color }}>
                      <span className="w-2 h-2 rounded-full" style={{ background: p.color }} />
                      {p.name}: {metric.unit === 'R$' ? 'R$ ' : ''}{fmt(p.value)}{metric.unit !== 'R$' ? ` ${metric.unit}` : ''}
                    </p>
                  ))}
                </div>
              );
            }} />
            {stationTotals.map((s) => (
              <Line
                key={s.name}
                type="monotone"
                dataKey={s.name}
                stroke={s.color}
                strokeWidth={2}
                dot={{ r: 2, fill: s.color }}
                activeDot={{ r: 4, strokeWidth: 0 }}
                connectNulls
              />
            ))}
          </LineChart>
        </ResponsiveContainer>

        {/* Summary cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-4">
          {stationTotals.map((s, i) => (
            <div key={i} className="rounded-xl p-3" style={{ background: 'hsl(var(--surface-0))', border: `1px solid ${s.color}30` }}>
              <div className="flex items-center gap-1.5 mb-1">
                <div className="w-2 h-2 rounded-full" style={{ background: s.color }} />
                <span className="text-[10px] font-bold text-foreground truncate">{s.name}</span>
              </div>
              <p className="text-[9px] text-muted-foreground uppercase">{metric.label}</p>
              <p className="text-sm font-mono font-bold" style={{ color: s.color }}>
                {metric.unit === 'R$' ? 'R$ ' : ''}{fmt(s.total)}{metric.unit !== 'R$' ? ` ${metric.unit}` : ''}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}