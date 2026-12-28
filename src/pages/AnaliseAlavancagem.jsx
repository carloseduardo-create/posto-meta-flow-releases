import { useMemo } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RTooltip, ResponsiveContainer, Cell } from 'recharts';
import { format } from 'date-fns';
import { Skeleton } from '@/components/ui/skeleton';
import { Fuel, FlaskConical, Droplets, Package, DollarSign, TrendingUp, Award } from 'lucide-react';
import LeverageAnalysis from '@/components/analysis/LeverageAnalysis';
import { useStation } from '@/lib/StationContext';

const WEEKDAYS = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'];

const fmt = (n, d = 0) => (n || 0).toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d });

export default function AnaliseAlavancagem() {
  const now = new Date();
  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear();
  const prevDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const prevMonth = prevDate.getMonth() + 1;
  const prevYear = prevDate.getFullYear();
  const { activeStation } = useStation();

  const { data: currentSales = [], isLoading } = useQuery({
    queryKey: ['sales', activeStation?.id, currentMonth, currentYear],
    queryFn: () => base44.entities.DailySale.filter({ month: currentMonth, year: currentYear, station_id: activeStation?.id }, 'date')
  });

  const { data: prevSales = [] } = useQuery({
    queryKey: ['sales', activeStation?.id, prevMonth, prevYear],
    queryFn: () => base44.entities.DailySale.filter({ month: prevMonth, year: prevYear, station_id: activeStation?.id }, 'date')
  });

  const allSales = useMemo(() => [...prevSales, ...currentSales], [prevSales, currentSales]);

  // Last 7 days (D-1: exclude today)
  const last7Days = useMemo(() => {
    const todayStr = now.toISOString().split('T')[0];
    return allSales
      .filter(s => s.date < todayStr && (s.fuel_sale || s.additives_sale || s.arla_sale || s.aggregates_sale || s.gross_profit))
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 7)
      .reverse();
  }, [allSales, now]);

  const dateRange = last7Days.length > 0
    ? `${format(new Date(last7Days[0].date + 'T12:00:00'), 'dd/MM')} — ${format(new Date(last7Days[last7Days.length - 1].date + 'T12:00:00'), 'dd/MM')}`
    : '—';

  // Weekday averages across all fetched data
  const weekdayAverages = useMemo(() => {
    const buckets = Array.from({ length: 7 }, () => ({ count: 0, fuel: 0, additives: 0, arla: 0, aggregates: 0, gross_profit: 0 }));
    allSales.forEach(s => {
      if (!s.fuel_sale && !s.additives_sale && !s.arla_sale && !s.aggregates_sale && !s.gross_profit) return;
      const d = new Date(s.date + 'T12:00:00');
      let dow = d.getDay();
      dow = dow === 0 ? 6 : dow - 1; // 0=Mon..6=Sun
      buckets[dow].count++;
      buckets[dow].fuel += s.fuel_sale || 0;
      buckets[dow].additives += s.additives_sale || 0;
      buckets[dow].arla += s.arla_sale || 0;
      buckets[dow].aggregates += s.aggregates_sale || 0;
      buckets[dow].gross_profit += s.gross_profit || 0;
    });
    return buckets.map((b, i) => ({
      weekday: WEEKDAYS[i],
      fuel: b.count ? b.fuel / b.count : 0,
      additives: b.count ? b.additives / b.count : 0,
      arla: b.count ? b.arla / b.count : 0,
      aggregates: b.count ? b.aggregates / b.count : 0,
      gross_profit: b.count ? b.gross_profit / b.count : 0,
      count: b.count,
    }));
  }, [allSales]);

  // Rank weekdays by fuel volume (primary)
  const ranked = [...weekdayAverages].filter(w => w.count > 0).sort((a, b) => b.fuel - a.fuel);
  const bestDay = ranked[0]?.weekday;
  const secondBest = ranked[1]?.weekday;

  // 7-day averages
  const avg7 = useMemo(() => {
    if (last7Days.length === 0) return { fuel: 0, additives: 0, arla: 0, aggregates: 0, gross_profit: 0 };
    const sum = last7Days.reduce((a, s) => ({
      fuel: a.fuel + (s.fuel_sale || 0),
      additives: a.additives + (s.additives_sale || 0),
      arla: a.arla + (s.arla_sale || 0),
      aggregates: a.aggregates + (s.aggregates_sale || 0),
      gross_profit: a.gross_profit + (s.gross_profit || 0),
    }), { fuel: 0, additives: 0, arla: 0, aggregates: 0, gross_profit: 0 });
    const n = last7Days.length;
    return { fuel: sum.fuel / n, additives: sum.additives / n, arla: sum.arla / n, aggregates: sum.aggregates / n, gross_profit: sum.gross_profit / n };
  }, [last7Days]);

  const kpi7 = [
    { label: 'Combustível', color: '#3b82f6', icon: Fuel, display: `${fmt(avg7.fuel, 0)} L` },
    { label: 'Aditivos', color: '#f97316', icon: FlaskConical, display: fmt(avg7.additives, 1) },
    { label: 'ARLA', color: '#eab308', icon: Droplets, display: `${fmt(avg7.arla, 0)} L` },
    { label: 'Agregados', color: '#a855f7', icon: Package, display: `R$ ${fmt(avg7.aggregates, 0)}` },
    { label: 'Lucro Bruto', color: '#10b981', icon: DollarSign, display: `R$ ${fmt(avg7.gross_profit, 0)}` },
  ];

  const chartData = weekdayAverages.map(w => ({
    weekday: w.weekday.slice(0, 3),
    fuel: Math.round(w.fuel),
    full: w.weekday,
    count: w.count,
  }));

  return (
    <div className="p-4 md:p-8 max-w-[1400px] mx-auto space-y-6 bg-background text-foreground">
      {/* Header */}
      <div>
        <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Análise de Alavancagem</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Comparativo dos 7 últimos dias — {dateRange}
        </p>
      </div>

      {isLoading ? (
        <Skeleton className="h-96 rounded-2xl" />
      ) : last7Days.length === 0 ? (
        <div className="rounded-2xl p-12 text-center" style={{ background: 'hsl(var(--surface-2))', border: '1px solid hsl(var(--surface-border))' }}>
          <TrendingUp className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
          <p className="text-muted-foreground">Sem dados de vendas nos últimos 7 dias.</p>
        </div>
      ) : (
        <>
          {/* 7-day average KPIs */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            {kpi7.map(kpi => (
              <div key={kpi.label} className="rounded-2xl p-4" style={{ background: 'hsl(var(--surface-2))', border: '1px solid hsl(var(--surface-border))' }}>
                <div className="flex items-center gap-2 mb-2">
                  <kpi.icon className="w-4 h-4" style={{ color: kpi.color }} />
                  <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">{kpi.label}</span>
                </div>
                <span className="text-xl font-black font-mono" style={{ color: kpi.color }}>{kpi.display}</span>
                <p className="text-[10px] text-muted-foreground mt-1">média/dia (7d)</p>
              </div>
            ))}
          </div>

          {/* Bar chart — weekday averages */}
          <div className="rounded-2xl p-5" style={{ background: 'hsl(var(--surface-2))', border: '1px solid hsl(var(--surface-border))' }}>
            <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground mb-4">Média Volumétrica por Dia da Semana — Combustível (L)</h3>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={chartData} margin={{ top: 10, right: 10, bottom: 0, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--surface-border))" vertical={false} />
                <XAxis dataKey="weekday" tick={{ fontSize: 11, fill: 'hsl(var(--text-muted))' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: 'hsl(var(--text-muted))' }} axisLine={false} tickLine={false} width={50} tickFormatter={v => `${v}L`} />
                <RTooltip cursor={{ fill: 'hsl(var(--surface-border))' }} content={({ active, payload }) => active && payload?.length ? (
                  <div className="rounded-xl p-3 text-xs" style={{ background: 'hsl(var(--surface-3))', border: '1px solid hsl(var(--surface-border))' }}>
                    <p className="font-bold text-foreground mb-1">{payload[0].payload.full}</p>
                    <p className="text-blue-400">{fmt(payload[0].value)} L (média)</p>
                    <p className="text-muted-foreground text-[10px]">{payload[0].payload.count} dia(s)</p>
                  </div>
                ) : null} />
                <Bar dataKey="fuel" radius={[6, 6, 0, 0]}>
                  {chartData.map((entry, i) => (
                    <Cell key={i} fill={entry.full === bestDay ? '#00b050' : entry.full === secondBest ? '#3b82f6' : '#475569'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
            <div className="flex items-center gap-4 mt-3 text-[10px] text-muted-foreground">
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-500" /> Melhor dia</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-blue-500" /> 2º melhor</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-slate-500" /> Demais</span>
            </div>
          </div>

          {/* Weekday breakdown table */}
          <div className="rounded-2xl overflow-hidden" style={{ background: 'hsl(var(--surface-2))', border: '1px solid hsl(var(--surface-border))' }}>
            <div className="px-5 py-3 border-b border-border/50 flex items-center gap-2">
              <Award className="w-4 h-4 text-amber-400" />
              <span className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">Média por Dia da Semana — Seg a Dom</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr style={{ background: 'hsl(var(--surface-3))' }}>
                    <th className="text-left px-4 py-2.5 text-[9px] font-black uppercase tracking-widest text-muted-foreground">Dia da Semana</th>
                    <th className="text-right px-4 py-2.5 text-[9px] font-black uppercase tracking-widest text-blue-400">Combustível</th>
                    <th className="text-right px-4 py-2.5 text-[9px] font-black uppercase tracking-widest text-orange-400">Aditivos</th>
                    <th className="text-right px-4 py-2.5 text-[9px] font-black uppercase tracking-widest text-yellow-400">ARLA</th>
                    <th className="text-right px-4 py-2.5 text-[9px] font-black uppercase tracking-widest text-violet-400">Agregados</th>
                    <th className="text-right px-4 py-2.5 text-[9px] font-black uppercase tracking-widest text-emerald-400">Lucro Bruto</th>
                    <th className="text-right px-4 py-2.5 text-[9px] font-black uppercase tracking-widest text-muted-foreground">Rank</th>
                  </tr>
                </thead>
                <tbody>
                  {weekdayAverages.map((w, i) => {
                    const rank = ranked.findIndex(r => r.weekday === w.weekday);
                    const isBest = w.weekday === bestDay;
                    return (
                      <tr key={w.weekday} style={{ background: isBest ? '#00b05010' : i % 2 === 0 ? 'hsl(var(--surface-2))' : 'hsl(var(--surface-2))', borderBottom: '1px solid hsl(var(--surface-border))' }}>
                        <td className="px-4 py-2.5 font-bold text-foreground">
                          <span className="flex items-center gap-2">
                            {isBest && <Award className="w-3 h-3 text-amber-400" />}
                            {w.weekday}
                            {w.count > 0 && <span className="text-[9px] text-muted-foreground font-normal">({w.count}d)</span>}
                          </span>
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono text-blue-400">{w.count > 0 ? `${fmt(w.fuel, 0)} L` : '—'}</td>
                        <td className="px-4 py-2.5 text-right font-mono text-orange-400">{w.count > 0 ? fmt(w.additives, 1) : '—'}</td>
                        <td className="px-4 py-2.5 text-right font-mono text-yellow-400">{w.count > 0 ? `${fmt(w.arla, 0)} L` : '—'}</td>
                        <td className="px-4 py-2.5 text-right font-mono text-violet-400">{w.count > 0 ? `R$ ${fmt(w.aggregates, 0)}` : '—'}</td>
                        <td className="px-4 py-2.5 text-right font-mono text-emerald-400">{w.count > 0 ? `R$ ${fmt(w.gross_profit, 0)}` : '—'}</td>
                        <td className="px-4 py-2.5 text-right font-mono font-bold" style={{ color: rank === 0 ? '#00b050' : rank === 1 ? '#3b82f6' : '#888' }}>
                          {w.count > 0 ? `#${rank + 1}` : '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Last 7 days detail */}
          <div className="rounded-2xl overflow-hidden" style={{ background: 'hsl(var(--surface-2))', border: '1px solid hsl(var(--surface-border))' }}>
            <div className="px-5 py-3 border-b border-border/50">
              <span className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">Detalhamento — 7 Últimos Dias</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr style={{ background: 'hsl(var(--surface-3))' }}>
                    <th className="text-left px-4 py-2.5 text-[9px] font-black uppercase tracking-widest text-muted-foreground">Data</th>
                    <th className="text-left px-4 py-2.5 text-[9px] font-black uppercase tracking-widest text-muted-foreground">Dia</th>
                    <th className="text-right px-4 py-2.5 text-[9px] font-black uppercase tracking-widest text-blue-400">Combustível</th>
                    <th className="text-right px-4 py-2.5 text-[9px] font-black uppercase tracking-widest text-orange-400">Aditivos</th>
                    <th className="text-right px-4 py-2.5 text-[9px] font-black uppercase tracking-widest text-yellow-400">ARLA</th>
                    <th className="text-right px-4 py-2.5 text-[9px] font-black uppercase tracking-widest text-violet-400">Agregados</th>
                    <th className="text-right px-4 py-2.5 text-[9px] font-black uppercase tracking-widest text-emerald-400">Lucro Bruto</th>
                  </tr>
                </thead>
                <tbody>
                  {last7Days.map((s, i) => {
                    const d = new Date(s.date + 'T12:00:00');
                    let dow = d.getDay();
                    dow = dow === 0 ? 6 : dow - 1;
                    const aboveAvg = (s.fuel_sale || 0) >= avg7.fuel;
                    return (
                      <tr key={s.date} style={{ background: i % 2 === 0 ? 'hsl(var(--surface-2))' : 'hsl(var(--surface-2))', borderBottom: '1px solid hsl(var(--surface-border))' }}>
                        <td className="px-4 py-2.5 font-mono font-bold text-foreground">{format(d, 'dd/MM')}</td>
                        <td className="px-4 py-2.5 font-bold" style={{ color: aboveAvg ? '#00b050' : '#ef4444' }}>{WEEKDAYS[dow]}</td>
                        <td className="px-4 py-2.5 text-right font-mono text-blue-400">{fmt(s.fuel_sale || 0, 0)} L</td>
                        <td className="px-4 py-2.5 text-right font-mono text-orange-400">{fmt(s.additives_sale || 0, 1)}</td>
                        <td className="px-4 py-2.5 text-right font-mono text-yellow-400">{fmt(s.arla_sale || 0, 0)} L</td>
                        <td className="px-4 py-2.5 text-right font-mono text-violet-400">R$ {fmt(s.aggregates_sale || 0, 0)}</td>
                        <td className="px-4 py-2.5 text-right font-mono text-emerald-400">R$ {fmt(s.gross_profit || 0, 0)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* LLM Analysis */}
          <LeverageAnalysis weekdayAverages={weekdayAverages} last7Days={last7Days} avg7={avg7} bestDay={bestDay} />
        </>
      )}
    </div>
  );
}