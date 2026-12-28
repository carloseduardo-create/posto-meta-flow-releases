import { useState, useMemo } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RTooltip, ResponsiveContainer, Legend } from 'recharts';
import { format } from 'date-fns';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import MonthSelector from '@/components/shared/MonthSelector';
import { getMonthName } from '@/lib/goalUtils';
import { TrendingUp, TrendingDown, Award, CalendarRange } from 'lucide-react';
import { useStation } from '@/lib/StationContext';

const WEEKDAYS = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'];
const WD_SHORT = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];

const fmt = (n, d = 0) => (n || 0).toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d });

function computeWeekdayStats(sales) {
  const buckets = Array.from({ length: 7 }, () => ({ days: [], fuel: 0, additives: 0, arla: 0, aggregates: 0, gross_profit: 0, count: 0 }));
  sales.forEach(s => {
    if (!s.fuel_sale && !s.additives_sale && !s.arla_sale && !s.aggregates_sale && !s.gross_profit) return;
    const d = new Date(s.date + 'T12:00:00');
    let dow = d.getDay();
    dow = dow === 0 ? 6 : dow - 1;
    buckets[dow].count++;
    buckets[dow].fuel += s.fuel_sale || 0;
    buckets[dow].additives += s.additives_sale || 0;
    buckets[dow].arla += s.arla_sale || 0;
    buckets[dow].aggregates += s.aggregates_sale || 0;
    buckets[dow].gross_profit += s.gross_profit || 0;
    buckets[dow].days.push(s);
  });
  return buckets.map((b, i) => ({
    weekday: WEEKDAYS[i],
    short: WD_SHORT[i],
    days: b.days.sort((a, c) => a.date.localeCompare(c.date)),
    avgFuel: b.count ? b.fuel / b.count : 0,
    avgAdditives: b.count ? b.additives / b.count : 0,
    avgArla: b.count ? b.arla / b.count : 0,
    avgAggregates: b.count ? b.aggregates / b.count : 0,
    avgGrossProfit: b.count ? b.gross_profit / b.count : 0,
    count: b.count,
  }));
}

const ChartTip = ({ active, payload, label, currName, prevName }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl p-3 text-xs" style={{ background: 'hsl(var(--surface-3))', border: '1px solid hsl(var(--surface-border))' }}>
      <p className="font-bold text-foreground mb-1.5">{label}</p>
      {payload.map((p, i) => (
        <p key={i} className="flex items-center gap-1.5" style={{ color: p.color || p.fill }}>
          <span className="w-2 h-2 rounded-full" style={{ background: p.color || p.fill }} />
          {p.name === 'current' ? currName : prevName}: {fmt(p.value)} L
        </p>
      ))}
    </div>
  );
};

export default function ComparativoSemanal() {
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());

  const prevDate = new Date(year, month - 2, 1);
  const prevMonth = prevDate.getMonth() + 1;
  const prevYear = prevDate.getFullYear();
  const { activeStation } = useStation();

  const { data: rawCurrent = [], isLoading } = useQuery({
    queryKey: ['sales', activeStation?.id, month, year],
    queryFn: () => base44.entities.DailySale.filter({ month, year, station_id: activeStation?.id }, 'date')
  });

  const { data: prevSales = [] } = useQuery({
    queryKey: ['sales', activeStation?.id, prevMonth, prevYear],
    queryFn: () => base44.entities.DailySale.filter({ month: prevMonth, year: prevYear, station_id: activeStation?.id }, 'date')
  });

  // D-1: exclude today when viewing current month
  const todayStr = now.toISOString().split('T')[0];
  const isCurrentMonth = month === now.getMonth() + 1 && year === now.getFullYear();
  const currentSales = useMemo(() => isCurrentMonth ? rawCurrent.filter(s => s.date < todayStr) : rawCurrent, [rawCurrent, isCurrentMonth, todayStr]);

  const currentStats = useMemo(() => computeWeekdayStats(currentSales), [currentSales]);
  const prevStats = useMemo(() => computeWeekdayStats(prevSales), [prevSales]);

  const currName = getMonthName(month);
  const prevName = getMonthName(prevMonth);

  // Peak weekday (by avg fuel)
  const currentPeak = useMemo(() => [...currentStats].filter(w => w.count > 0).sort((a, b) => b.avgFuel - a.avgFuel)[0], [currentStats]);
  const prevPeak = useMemo(() => [...prevStats].filter(w => w.count > 0).sort((a, b) => b.avgFuel - a.avgFuel)[0], [prevStats]);
  const peaksMatch = currentPeak && prevPeak && currentPeak.weekday === prevPeak.weekday;

  // Chart data
  const chartData = currentStats.map((w, i) => ({
    weekday: w.short,
    current: Math.round(w.avgFuel),
    previous: Math.round(prevStats[i].avgFuel),
  }));

  // Comparison table
  const comparison = currentStats.map((w, i) => {
    const prev = prevStats[i];
    const delta = w.avgFuel - prev.avgFuel;
    const pct = prev.avgFuel > 0 ? (delta / prev.avgFuel) * 100 : null;
    return { ...w, prevAvgFuel: prev.avgFuel, prevCount: prev.count, delta, pct };
  });

  const hasData = currentStats.some(w => w.count > 0) || prevStats.some(w => w.count > 0);

  return (
    <div className="p-4 md:p-8 max-w-[1400px] mx-auto space-y-6 bg-background text-foreground">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Comparativo Semanal</h1>
          <p className="text-sm text-muted-foreground mt-1">
            {currName} {year} vs {prevName} {prevYear}
          </p>
        </div>
        <MonthSelector month={month} year={year} onChange={(m, y) => { setMonth(m); setYear(y); }} />
      </div>

      {isLoading ? (
        <Skeleton className="h-96 rounded-2xl" />
      ) : !hasData ? (
        <div className="rounded-2xl p-12 text-center" style={{ background: 'hsl(var(--surface-2))', border: '1px solid hsl(var(--surface-border))' }}>
          <CalendarRange className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
          <p className="text-muted-foreground">Sem dados de vendas neste período.</p>
        </div>
      ) : (
        <>
          {/* Peak comparison banner */}
          {currentPeak && prevPeak && (
            <div className="rounded-2xl px-5 py-4 flex flex-wrap items-center gap-4" style={{ background: peaksMatch ? '#00b0501a' : '#f973161a', border: `1px solid ${peaksMatch ? '#00b05055' : '#f9731655'}` }}>
              <Award className="w-5 h-5" style={{ color: peaksMatch ? '#00b050' : '#f97316' }} />
              <div className="flex-1">
                <span className="font-bold" style={{ color: peaksMatch ? '#00b050' : '#f97316' }}>
                  {peaksMatch ? '✓ Dias de pico coincidem!' : '⚠ Dias de pico diferentes entre os meses'}
                </span>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Pico de <strong className="text-foreground">{currName}</strong>: <strong className="text-blue-400">{currentPeak.weekday}</strong> ({fmt(currentPeak.avgFuel, 0)} L/dia)
                  {' — '}Pico de <strong className="text-foreground">{prevName}</strong>: <strong className="text-foreground">{prevPeak.weekday}</strong> ({fmt(prevPeak.avgFuel, 0)} L/dia)
                </p>
              </div>
            </div>
          )}

          {/* Comparison chart */}
          <div className="rounded-2xl p-5" style={{ background: 'hsl(var(--surface-2))', border: '1px solid hsl(var(--surface-border))' }}>
            <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground mb-4">Média de Combustível por Dia da Semana — {currName} vs {prevName} (L)</h3>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={chartData} margin={{ top: 10, right: 10, bottom: 0, left: 0 }} barGap={4}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--surface-border))" vertical={false} />
                <XAxis dataKey="weekday" tick={{ fontSize: 11, fill: 'hsl(var(--text-muted))' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: 'hsl(var(--text-muted))' }} axisLine={false} tickLine={false} width={50} tickFormatter={v => `${v}L`} />
                <RTooltip cursor={{ fill: 'hsl(var(--surface-border))' }} content={<ChartTip currName={currName} prevName={prevName} />} />
                <Legend wrapperStyle={{ fontSize: 11 }} formatter={v => v === 'current' ? currName : prevName} />
                <Bar dataKey="current" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                <Bar dataKey="previous" fill="#64748b" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Comparison table */}
          <div className="rounded-2xl overflow-hidden" style={{ background: 'hsl(var(--surface-2))', border: '1px solid hsl(var(--surface-border))' }}>
            <div className="px-5 py-3 border-b border-border/50 flex items-center gap-2">
              <CalendarRange className="w-4 h-4 text-blue-400" />
              <span className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">Comparativo de Médias — {currName} vs {prevName}</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr style={{ background: 'hsl(var(--surface-3))' }}>
                    <th className="text-left px-4 py-2.5 text-[9px] font-black uppercase tracking-widest text-muted-foreground">Dia da Semana</th>
                    <th className="text-right px-4 py-2.5 text-[9px] font-black uppercase tracking-widest text-blue-400">{currName} (média L)</th>
                    <th className="text-right px-4 py-2.5 text-[9px] font-black uppercase tracking-widest text-muted-foreground">{prevName} (média L)</th>
                    <th className="text-right px-4 py-2.5 text-[9px] font-black uppercase tracking-widest text-muted-foreground">Diferença</th>
                    <th className="text-right px-4 py-2.5 text-[9px] font-black uppercase tracking-widest text-muted-foreground">Var. %</th>
                    <th className="text-center px-4 py-2.5 text-[9px] font-black uppercase tracking-widest text-muted-foreground">Tendência</th>
                  </tr>
                </thead>
                <tbody>
                  {comparison.map((w, i) => {
                    const isPeak = w.weekday === currentPeak?.weekday;
                    const isPrevPeak = w.weekday === prevPeak?.weekday;
                    const up = w.delta > 0;
                    return (
                      <tr key={w.weekday} style={{ background: isPeak ? '#3b82f610' : i % 2 === 0 ? 'hsl(var(--surface-2))' : 'hsl(var(--surface-2))', borderBottom: '1px solid hsl(var(--surface-border))' }}>
                        <td className="px-4 py-2.5 font-bold text-foreground">
                          <span className="flex items-center gap-1.5 flex-wrap">
                            {w.weekday}
                            {w.count > 0 && <span className="text-[9px] text-muted-foreground font-normal">({w.count}d)</span>}
                            {isPeak && <span className="text-[8px] px-1.5 py-0.5 rounded-full bg-blue-500/20 text-blue-400 font-bold">PILOTO</span>}
                            {isPrevPeak && !isPeak && <span className="text-[8px] px-1.5 py-0.5 rounded-full bg-slate-500/20 text-muted-foreground font-bold">PICO MÊS ANT.</span>}
                          </span>
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono text-blue-400">{w.count > 0 ? `${fmt(w.avgFuel, 0)} L` : '—'}</td>
                        <td className="px-4 py-2.5 text-right font-mono text-muted-foreground">{w.prevCount > 0 ? `${fmt(w.prevAvgFuel, 0)} L` : '—'}</td>
                        <td className="px-4 py-2.5 text-right font-mono" style={{ color: w.prevCount > 0 ? (up ? '#00b050' : '#ef4444') : '#888' }}>
                          {w.prevCount > 0 ? `${up ? '+' : ''}${fmt(w.delta, 0)} L` : '—'}
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono" style={{ color: w.pct !== null ? (up ? '#00b050' : '#ef4444') : '#888' }}>
                          {w.pct !== null ? `${up ? '+' : ''}${fmt(w.pct, 1)}%` : '—'}
                        </td>
                        <td className="px-4 py-2.5 text-center">
                          {w.prevCount > 0 ? (up ? <TrendingUp className="w-4 h-4 text-emerald-400 mx-auto" /> : <TrendingDown className="w-4 h-4 text-red-400 mx-auto" />) : '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Per-weekday breakdown */}
          <div className="rounded-2xl overflow-hidden" style={{ background: 'hsl(var(--surface-2))', border: '1px solid hsl(var(--surface-border))' }}>
            <div className="px-5 py-3 border-b border-border/50">
              <span className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">Detalhamento por Dia da Semana — {currName} {year}</span>
            </div>
            <div className="p-5">
              <Tabs defaultValue="Seg">
                <TabsList className="flex flex-wrap gap-1 mb-4 h-auto">
                  {currentStats.map(w => (
                    <TabsTrigger key={w.short} value={w.short} className="text-xs data-[state=active]:bg-blue-500/20 data-[state=active]:text-blue-400">
                      {w.short} {w.count > 0 && `(${w.count})`}
                    </TabsTrigger>
                  ))}
                </TabsList>
                {currentStats.map(w => (
                  <TabsContent key={w.short} value={w.short}>
                    {w.days.length === 0 ? (
                      <p className="text-muted-foreground text-sm text-center py-6">Nenhuma venda registrada às {w.weekday.toLowerCase()}-feiras neste mês.</p>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-xs border-collapse">
                          <thead>
                            <tr style={{ background: 'hsl(var(--surface-3))' }}>
                              <th className="text-left px-4 py-2 text-[9px] font-black uppercase tracking-widest text-muted-foreground">Data</th>
                              <th className="text-right px-4 py-2 text-[9px] font-black uppercase tracking-widest text-blue-400">Combustível</th>
                              <th className="text-right px-4 py-2 text-[9px] font-black uppercase tracking-widest text-orange-400">Aditivos</th>
                              <th className="text-right px-4 py-2 text-[9px] font-black uppercase tracking-widest text-yellow-400">ARLA</th>
                              <th className="text-right px-4 py-2 text-[9px] font-black uppercase tracking-widest text-violet-400">Agregados</th>
                              <th className="text-right px-4 py-2 text-[9px] font-black uppercase tracking-widest text-emerald-400">Lucro</th>
                            </tr>
                          </thead>
                          <tbody>
                            {w.days.map((s, i) => {
                              const d = new Date(s.date + 'T12:00:00');
                              return (
                                <tr key={s.date} style={{ background: i % 2 === 0 ? 'hsl(var(--surface-2))' : 'hsl(var(--surface-2))', borderBottom: '1px solid hsl(var(--surface-border))' }}>
                                  <td className="px-4 py-2 font-mono font-bold text-foreground">{format(d, 'dd/MM')}</td>
                                  <td className="px-4 py-2 text-right font-mono text-blue-400">{fmt(s.fuel_sale || 0, 0)} L</td>
                                  <td className="px-4 py-2 text-right font-mono text-orange-400">{fmt(s.additives_sale || 0, 1)}</td>
                                  <td className="px-4 py-2 text-right font-mono text-yellow-400">{fmt(s.arla_sale || 0, 0)} L</td>
                                  <td className="px-4 py-2 text-right font-mono text-violet-400">R$ {fmt(s.aggregates_sale || 0, 0)}</td>
                                  <td className="px-4 py-2 text-right font-mono text-emerald-400">R$ {fmt(s.gross_profit || 0, 0)}</td>
                                </tr>
                              );
                            })}
                          </tbody>
                          <tfoot>
                            <tr style={{ background: 'hsl(var(--surface-3))', borderTop: '2px solid hsl(var(--surface-border))' }}>
                              <td className="px-4 py-2.5 font-black text-foreground uppercase text-[10px]">Média {w.weekday}</td>
                              <td className="px-4 py-2.5 text-right font-mono font-black text-blue-400">{fmt(w.avgFuel, 0)} L</td>
                              <td className="px-4 py-2.5 text-right font-mono font-black text-orange-400">{fmt(w.avgAdditives, 1)}</td>
                              <td className="px-4 py-2.5 text-right font-mono font-black text-yellow-400">{fmt(w.avgArla, 0)} L</td>
                              <td className="px-4 py-2.5 text-right font-mono font-black text-violet-400">R$ {fmt(w.avgAggregates, 0)}</td>
                              <td className="px-4 py-2.5 text-right font-mono font-black text-emerald-400">R$ {fmt(w.avgGrossProfit, 0)}</td>
                            </tr>
                          </tfoot>
                        </table>
                      </div>
                    )}
                  </TabsContent>
                ))}
              </Tabs>
            </div>
          </div>
        </>
      )}
    </div>
  );
}