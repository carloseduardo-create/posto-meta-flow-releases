import { useState, useMemo } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { getDaysInMonth, getMonthName } from '@/lib/goalUtils';
import MonthSelector from '@/components/shared/MonthSelector';
import { Skeleton } from '@/components/ui/skeleton';
import { useStation } from '@/lib/StationContext';
import { TrendingUp, Droplets, Target, AlertTriangle, CheckCircle, Settings } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';
import { format } from 'date-fns';

const DEFAULT_PENETRATION = 4; // 4% do S10

function StatCard({ label, value, sub, color, icon: Icon, highlight }) {
  return (
    <div
      className="rounded-2xl p-4 flex flex-col gap-2"
      style={{
        background: highlight ? `${color}18` : 'hsl(var(--surface-2))',
        border: `1px solid ${highlight ? color + '55' : 'hsl(var(--surface-border))'}`,
      }}
    >
      <div className="flex items-center gap-2">
        <Icon className="w-4 h-4" style={{ color }} />
        <span className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">{label}</span>
      </div>
      <span className="text-2xl font-black font-mono" style={{ color }}>{value}</span>
      {sub && <span className="text-[11px] text-muted-foreground">{sub}</span>}
    </div>
  );
}

const ChartTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl p-3 text-xs shadow-xl" style={{ background: 'hsl(var(--surface-3))', border: '1px solid hsl(var(--surface-border))' }}>
      <p className="font-bold text-foreground mb-2">{label}</p>
      {payload.map((p, i) => (
        <div key={i} className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full" style={{ background: p.color }} />
          <span className="text-muted-foreground">{p.name}:</span>
          <span className="font-bold text-foreground">{Number(p.value).toLocaleString('pt-BR', { maximumFractionDigits: 2 })}{p.unit || ''}</span>
        </div>
      ))}
    </div>
  );
};

export default function Projecoes() {
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [penetrationPct, setPenetrationPct] = useState(DEFAULT_PENETRATION);
  const [editingPct, setEditingPct] = useState(false);
  const [tempPct, setTempPct] = useState(String(DEFAULT_PENETRATION));
  const { activeStation } = useStation();

  const { data: goals = [] } = useQuery({
    queryKey: ['goals', activeStation?.id, month, year],
    queryFn: () => base44.entities.MonthlyGoal.filter({ month, year, station_id: activeStation?.id })
  });

  const { data: sales = [], isLoading } = useQuery({
    queryKey: ['sales', activeStation?.id, month, year],
    queryFn: () => base44.entities.DailySale.filter({ month, year, station_id: activeStation?.id }, 'date')
  });

  const goal = goals[0] || {};
  const daysInMonth = getDaysInMonth(month, year);

  // S10 mensal vem da configuração de metas
  const totalS10Monthly = goal.s10_monthly || 0;

  // Meta ARLA = X% do S10 mensal
  const arlaGoalTotal = totalS10Monthly * (penetrationPct / 100);

  // Monthly totals
  const totals = useMemo(() => {
    const totalArla = sales.reduce((a, s) => a + (s.arla_sale || 0), 0);
    const arlaGoal = totalS10Monthly * (penetrationPct / 100);
    const pct = arlaGoal > 0 ? (totalArla / arlaGoal) * 100 : null;
    const missing = Math.max(0, arlaGoal - totalArla);
    return { totalS10: totalS10Monthly, totalArla, arlaGoal, pct, missing };
  }, [sales, totalS10Monthly, penetrationPct]);

  // Build cumulative daily rows — ARLA acumulada dia a dia vs meta acumulada proporcional
  const dailyData = useMemo(() => {
    if (totalS10Monthly === 0) return [];
    const dailyArlaGoal = arlaGoalTotal / daysInMonth; // meta diária proporcional
    let cumArla = 0;
    return sales
      .filter(s => s.arla_sale > 0 || cumArla > 0)
      .filter(s => s.arla_sale > 0)
      .map(s => {
        cumArla += s.arla_sale || 0;
        return {
          date: s.date,
          name: format(new Date(s.date + 'T12:00:00'), 'dd/MM'),
          arlaVendida: s.arla_sale || 0,
          arlaGoalDay: dailyArlaGoal,
          arlaAcumulada: cumArla,
          pctAcumulado: arlaGoalTotal > 0 ? (cumArla / arlaGoalTotal) * 100 : null,
        };
      });
  }, [sales, totalS10Monthly, arlaGoalTotal, daysInMonth]);

  const isOnTarget = totals.pct !== null && totals.pct >= 100;

  const handlePctSave = () => {
    const v = parseFloat(tempPct);
    if (!isNaN(v) && v > 0 && v <= 100) setPenetrationPct(v);
    setEditingPct(false);
  };

  const fmt = (n, d = 0) => n.toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d });

  return (
    <div className="p-4 md:p-8 max-w-[1400px] mx-auto space-y-6 bg-background text-foreground">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Projeções — ARLA / S10</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Penetração de ARLA sobre Diesel S10 — {getMonthName(month)} {year}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <MonthSelector month={month} year={year} onChange={(m, y) => { setMonth(m); setYear(y); }} />

          {/* Penetration % editor */}
          <div
            className="flex items-center gap-2 rounded-xl px-3 py-2 cursor-pointer transition-all"
            style={{ background: 'hsl(var(--surface-3))', border: '1px solid hsl(var(--surface-border))' }}
            title="Clique para editar % de penetração"
          >
            <Settings className="w-3.5 h-3.5 text-muted-foreground" />
            {editingPct ? (
              <div className="flex items-center gap-1">
                <input
                  autoFocus
                  type="number"
                  min="0.1"
                  max="100"
                  step="0.1"
                  value={tempPct}
                  onChange={e => setTempPct(e.target.value)}
                  onBlur={handlePctSave}
                  onKeyDown={e => { if (e.key === 'Enter') handlePctSave(); if (e.key === 'Escape') setEditingPct(false); }}
                  className="w-14 text-center font-mono text-xs font-bold bg-transparent border-b border-blue-400 text-foreground outline-none"
                />
                <span className="text-xs text-muted-foreground">%</span>
              </div>
            ) : (
              <button
                onClick={() => { setTempPct(String(penetrationPct)); setEditingPct(true); }}
                className="flex items-center gap-1 text-xs font-bold text-foreground hover:text-blue-400 transition-colors"
              >
                Meta penetração: <span className="text-blue-400 font-mono ml-1">{penetrationPct}%</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {Array(4).fill(0).map((_, i) => <Skeleton key={i} className="h-28 rounded-2xl" />)}
        </div>
      ) : (
        <>
          {/* KPI Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <StatCard
              label="Diesel S10 do Mês"
              value={`${fmt(totals.totalS10, 0)} L`}
              sub="Volume configurado nas metas"
              color="#3b82f6"
              icon={TrendingUp}
            />
            <StatCard
              label="ARLA Vendida"
              value={`${fmt(totals.totalArla, 0)} L`}
              sub={`${totals.totalArla > 0 && totals.totalS10 > 0 ? fmt((totals.totalArla / totals.totalS10) * 100, 2) + '% do S10' : 'Nenhuma venda registrada'}`}
              color="#10b981"
              icon={Droplets}
            />
            <StatCard
              label={`Meta ARLA (${penetrationPct}% do S10)`}
              value={`${fmt(totals.arlaGoal, 0)} L`}
              sub={`${penetrationPct}% × ${fmt(totals.totalS10, 0)} L`}
              color="#f97316"
              icon={Target}
            />
            {isOnTarget ? (
              <StatCard
                label="% Penetração Atingida"
                value={`${fmt(totals.pct ?? 0, 1)}%`}
                sub="✓ Meta de penetração atingida!"
                color="#00b050"
                icon={CheckCircle}
                highlight
              />
            ) : (
              <StatCard
                label="% Atingido / Falta"
                value={totals.pct !== null ? `${fmt(totals.pct, 1)}%` : '—'}
                sub={totals.missing > 0 ? `Faltam ${fmt(totals.missing, 0)} L para a meta` : totalS10Monthly === 0 ? 'S10 não configurado' : 'Sem vendas'}
                color="#ef4444"
                icon={AlertTriangle}
                highlight
              />
            )}
          </div>

          {/* Summary banner */}
          {totals.totalS10 > 0 && totals.totalArla > 0 && (
            <div
              className="rounded-2xl px-5 py-3 flex flex-wrap items-center gap-6 text-sm"
              style={{
                background: isOnTarget ? '#00b05018' : '#ef444418',
                border: `1px solid ${isOnTarget ? '#00b05055' : '#ef444455'}`,
              }}
            >
              <span className="font-bold" style={{ color: isOnTarget ? '#00b050' : '#ef4444' }}>
                {isOnTarget ? '✓ Meta de penetração atingida!' : '⚠ Abaixo da meta de penetração'}
              </span>
              <span className="text-muted-foreground text-xs">
                Vendeu <strong className="text-foreground">{fmt(totals.totalArla, 0)} L</strong> de ARLA —{' '}
                S10 do mês: <strong className="text-foreground">{fmt(totals.totalS10, 0)} L</strong> —{' '}
                penetração atual: <strong className="text-foreground">{fmt((totals.totalArla / totals.totalS10) * 100, 2)}%</strong> —{' '}
                meta: <strong className="text-foreground">{penetrationPct}%</strong> ({fmt(totals.arlaGoal, 0)} L)
                {totals.missing > 0 && (
                  <> — faltam <strong className="text-red-400">{fmt(totals.missing, 0)} L</strong></>
                )}
              </span>
            </div>
          )}

          {/* Aviso S10 não configurado */}
          {totalS10Monthly === 0 && (
            <div className="rounded-2xl px-5 py-3 flex items-center gap-3 text-sm" style={{ background: '#f9731618', border: '1px solid #f9731655' }}>
              <AlertTriangle className="w-4 h-4 text-orange-400 flex-shrink-0" />
              <span className="text-orange-300">Diesel S10 do mês não configurado. Acesse <strong>Configurar Metas</strong> e informe o volume de S10 do mês.</span>
            </div>
          )}

          {/* Charts */}
          {totalS10Monthly > 0 && dailyData.length > 0 ? (
            <div className="grid md:grid-cols-2 gap-4">
              {/* ARLA vendida por dia vs meta diária */}
              <div className="rounded-2xl p-5" style={{ background: 'hsl(var(--surface-2))', border: '1px solid hsl(var(--surface-border))' }}>
                <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground mb-4">ARLA Vendida por Dia vs Meta Diária (L)</h3>
                <ResponsiveContainer width="100%" height={240}>
                  <AreaChart data={dailyData} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
                    <defs>
                      <linearGradient id="gArla" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="gGoal" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#f97316" stopOpacity={0.15} />
                        <stop offset="95%" stopColor="#f97316" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--surface-border))" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 9, fill: 'hsl(var(--text-muted))' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 9, fill: 'hsl(var(--text-muted))' }} axisLine={false} tickLine={false} width={45} tickFormatter={v => `${v}L`} />
                    <Tooltip content={<ChartTooltip />} />
                    <Area type="monotone" dataKey="arlaGoalDay" name="Meta Diária" stroke="#f97316" strokeWidth={1.5} strokeDasharray="4 3" fill="url(#gGoal)" dot={false} activeDot={{ r: 3, strokeWidth: 0 }} unit="L" />
                    <Area type="monotone" dataKey="arlaVendida" name="ARLA Vendida" stroke="#10b981" strokeWidth={2} fill="url(#gArla)" dot={false} activeDot={{ r: 4, strokeWidth: 0 }} unit="L" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              {/* ARLA acumulada vs meta total */}
              <div className="rounded-2xl p-5" style={{ background: 'hsl(var(--surface-2))', border: '1px solid hsl(var(--surface-border))' }}>
                <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground mb-4">% Penetração Acumulada (ARLA / Meta do Mês)</h3>
                <ResponsiveContainer width="100%" height={240}>
                  <AreaChart data={dailyData} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
                    <defs>
                      <linearGradient id="gPct" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#a855f7" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#a855f7" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--surface-border))" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 9, fill: 'hsl(var(--text-muted))' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 9, fill: 'hsl(var(--text-muted))' }} axisLine={false} tickLine={false} width={40} tickFormatter={v => `${v}%`} />
                    <ReferenceLine y={100} stroke="#f97316" strokeDasharray="4 3" strokeWidth={1.5} label={{ value: `100% (meta)`, fill: '#f97316', fontSize: 9, position: 'right' }} />
                    <Tooltip content={<ChartTooltip />} />
                    <Area type="monotone" dataKey="pctAcumulado" name="% da Meta Atingida" stroke="#a855f7" strokeWidth={2} fill="url(#gPct)" dot={false} activeDot={{ r: 4, strokeWidth: 0 }} unit="%" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          ) : totalS10Monthly > 0 ? (
            <div className="rounded-2xl p-12 text-center" style={{ background: 'hsl(var(--surface-2))', border: '1px solid hsl(var(--surface-border))' }}>
              <Droplets className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
              <p className="text-muted-foreground text-sm font-medium">Nenhum dado de ARLA registrado neste mês.</p>
              <p className="text-muted-foreground text-xs mt-1">Registre as vendas de ARLA nas vendas diárias.</p>
            </div>
          ) : null}

          {/* Daily table */}
          {totalS10Monthly > 0 && dailyData.length > 0 && (
            <div className="rounded-2xl overflow-hidden" style={{ background: 'hsl(var(--surface-2))', border: '1px solid hsl(var(--surface-border))' }}>
              <div className="px-5 py-3 border-b border-border/50">
                <span className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">Detalhamento Diário</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr style={{ background: 'hsl(var(--surface-3))' }}>
                      {['Data', `Meta Diária (${penetrationPct}% S10/dia)`, 'ARLA Vendida', 'ARLA Acumulada', '% Meta Atingida', 'Falta para Meta (L)'].map(h => (
                        <th key={h} className="text-left text-[9px] font-black uppercase tracking-widest text-muted-foreground px-4 py-2.5">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {dailyData.map((row, i) => {
                      const ok = row.pctAcumulado !== null && row.pctAcumulado >= 100;
                      const falta = Math.max(0, totals.arlaGoal - row.arlaAcumulada);
                      return (
                        <tr key={row.date} style={{ background: i % 2 === 0 ? 'hsl(var(--surface-2))' : 'hsl(var(--surface-2))', borderBottom: '1px solid hsl(var(--surface-border))' }}>
                          <td className="px-4 py-2 font-mono font-bold text-foreground">{row.name}</td>
                          <td className="px-4 py-2 font-mono text-orange-400">{fmt(row.arlaGoalDay, 1)} L</td>
                          <td className="px-4 py-2 font-mono text-emerald-400">{fmt(row.arlaVendida, 0)} L</td>
                          <td className="px-4 py-2 font-mono text-blue-400">{fmt(row.arlaAcumulada, 0)} L</td>
                          <td className="px-4 py-2 font-mono font-bold" style={{ color: ok ? '#00b050' : row.pctAcumulado !== null ? '#ef4444' : '#888' }}>
                            {row.pctAcumulado !== null ? `${fmt(row.pctAcumulado, 1)}%` : '—'}
                          </td>
                          <td className="px-4 py-2 font-mono" style={{ color: falta > 0 ? '#ef4444' : '#00b050' }}>
                            {falta > 0 ? `${fmt(falta, 1)} L` : '✓'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}