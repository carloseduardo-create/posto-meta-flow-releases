import { useState, useMemo, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getDaysInMonth, getMonthName } from '@/lib/goalUtils';
import MonthSelector from '@/components/shared/MonthSelector';
import { Skeleton } from '@/components/ui/skeleton';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useStation } from '@/lib/StationContext';
import { Fuel, DollarSign, Users, TrendingUp, Target, Calculator, Truck } from 'lucide-react';

const fmtBRL4 = (n) => (n || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 4, maximumFractionDigits: 4 });
const fmtBRL2 = (n) => (n || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fmtNum = (n, d = 0) => (n || 0).toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d });

function IndicatorCard({ icon: Icon, label, value, sublabel, accent }) {
  return (
    <div className="rounded-2xl p-4" style={{ background: 'hsl(var(--surface-2))', border: `1px solid ${accent}25` }}>
      <div className="flex items-center gap-2 mb-2">
        <Icon className="w-4 h-4" style={{ color: accent }} />
        <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">{label}</span>
      </div>
      <p className="text-xl font-black font-mono leading-tight" style={{ color: accent }}>
        {value}
      </p>
      {sublabel && <p className="text-[10px] text-muted-foreground mt-1">{sublabel}</p>}
    </div>
  );
}

export default function Indicadores() {
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [fretePorLitro, setFretePorLitro] = useState('');
  const [numAtendentes, setNumAtendentes] = useState('');
  const { activeStation } = useStation();
  const queryClient = useQueryClient();

  const { data: goals = [], isLoading: goalsLoading } = useQuery({
    queryKey: ['goals-indicadores', activeStation?.id, month, year],
    queryFn: () => base44.entities.MonthlyGoal.filter({ month, year, station_id: activeStation?.id }),
    enabled: !!activeStation?.id
  });

  const { data: sales = [], isLoading: salesLoading } = useQuery({
    queryKey: ['sales-indicadores', activeStation?.id, month, year],
    queryFn: () => base44.entities.DailySale.filter({ month, year, station_id: activeStation?.id }),
    enabled: !!activeStation?.id
  });

  const goal = goals[0] || {};
  const isLoading = goalsLoading || salesLoading;

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.MonthlyGoal.update(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['goals-indicadores', activeStation?.id, month, year] })
  });

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.MonthlyGoal.create(data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['goals-indicadores', activeStation?.id, month, year] })
  });

  useEffect(() => {
    setFretePorLitro(goal?.frete_por_litro != null ? String(goal.frete_por_litro) : '');
    setNumAtendentes(goal?.num_atendentes != null ? String(goal.num_atendentes) : '');
  }, [month, year, goal?.id]);

  const handleSaveFrete = () => {
    const val = parseFloat(fretePorLitro) || 0;
    const currentVal = goal?.frete_por_litro || 0;
    if (val === currentVal) return;
    if (goal) {
      updateMutation.mutate({ id: goal.id, data: { frete_por_litro: val } });
    } else if (val !== 0) {
      createMutation.mutate({ month, year, station_id: activeStation?.id, frete_por_litro: val });
    }
  };

  const handleSaveAtendentes = () => {
    const val = parseInt(numAtendentes) || 0;
    const currentVal = goal?.num_atendentes || 0;
    if (val === currentVal) return;
    if (goal) {
      updateMutation.mutate({ id: goal.id, data: { num_atendentes: val } });
    } else if (val !== 0) {
      createMutation.mutate({ month, year, station_id: activeStation?.id, num_atendentes: val });
    }
  };

  const calc = useMemo(() => {
    const daysInMonth = getDaysInMonth(month, year);
    const isCurrentMonth = month === now.getMonth() + 1 && year === now.getFullYear();
    const todayStr = now.toISOString().split('T')[0];
    const validSales = isCurrentMonth ? sales.filter(s => s.date < todayStr) : sales;
    const daysElapsed = isCurrentMonth
      ? now.getDate() - 1
      : (new Date(year, month - 1, 1) <= now ? daysInMonth : 0);

    const totalFuel = validSales.reduce((sum, s) => sum + (s.fuel_sale || 0), 0);
    const totalProfit = validSales.reduce((sum, s) => sum + (s.gross_profit || 0), 0);
    const fuelGoal = goal.fuel_goal || 0;

    const lucroPorLitro = totalFuel > 0 ? totalProfit / totalFuel : 0;
    const frete = parseFloat(fretePorLitro) || 0;
    const lucroComFrete = lucroPorLitro - frete;

    const dailyAvgFuel = daysElapsed > 0 ? totalFuel / daysElapsed : 0;
    const projectedFuel = dailyAvgFuel * daysInMonth;

    const atendentes = parseInt(numAtendentes) || 0;
    const mediaAtualPorAtendente = atendentes > 0 ? totalFuel / atendentes : 0;
    const estimativaPorAtendente = atendentes > 0 ? fuelGoal / atendentes : 0;
    const projecaoPorAtendente = atendentes > 0 ? projectedFuel / atendentes : 0;

    return {
      daysInMonth, daysElapsed, isCurrentMonth,
      totalFuel, totalProfit, fuelGoal,
      lucroPorLitro, frete, lucroComFrete,
      projectedFuel, dailyAvgFuel,
      atendentes,
      mediaAtualPorAtendente, estimativaPorAtendente, projecaoPorAtendente
    };
  }, [sales, goal, month, year, now, fretePorLitro, numAtendentes]);

  if (isLoading) {
    return (
      <div className="p-4 md:p-8 max-w-[1200px] mx-auto space-y-6">
        <div className="flex justify-between items-center">
          <Skeleton className="h-8 w-56" />
          <Skeleton className="h-8 w-32" />
        </div>
        <Skeleton className="h-48 rounded-2xl" />
        <Skeleton className="h-48 rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="p-4 md:p-8 max-w-[1200px] mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <div className="flex items-center gap-2">
          <Calculator className="w-5 h-5 text-primary" />
          <h1 className="text-lg font-black uppercase tracking-wider text-foreground">Indicadores Operacionais</h1>
        </div>
        <MonthSelector month={month} year={year} onChange={(m, y) => { setMonth(m); setYear(y); }} />
      </div>

      {/* ── Lucro por Litro ── */}
      <div className="rounded-2xl p-5" style={{ background: 'hsl(var(--surface-1))', border: '1px solid hsl(var(--surface-border))' }}>
        <div className="flex items-center gap-2 mb-4">
          <DollarSign className="w-5 h-5 text-emerald-400" />
          <h2 className="text-sm font-black uppercase tracking-wider text-foreground">Lucro por Litro</h2>
          <span className="ml-auto text-xs font-bold text-emerald-400/80 bg-emerald-400/10 px-3 py-1 rounded-full border border-emerald-400/20">
            Lucro Bruto ÷ Volume − Frete
          </span>
        </div>

        {/* Frete input */}
        <div className="mb-4">
          <div className="space-y-1.5">
            <Label className="text-xs font-medium flex items-center gap-1.5">
              <Truck className="w-3.5 h-3.5 text-muted-foreground" />
              Frete por Litro (R$)
            </Label>
            <Input
              type="number"
              step="0.0001"
              value={fretePorLitro}
              onChange={e => setFretePorLitro(e.target.value)}
              onBlur={handleSaveFrete}
              onKeyDown={e => { if (e.key === 'Enter') e.target.blur(); }}
              placeholder="0,0000"
              className="font-mono max-w-[200px]"
            />
            <p className="text-[10px] text-muted-foreground">Salvo automaticamente para {getMonthName(month)} {year}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <IndicatorCard icon={DollarSign} label="Lucro Bruto Total" value={fmtBRL2(calc.totalProfit)} sublabel="Acumulado do mês (D-1)" accent="#10b981" />
          <IndicatorCard icon={Fuel} label="Volume Vendido" value={`${fmtNum(calc.totalFuel, 0)} L`} sublabel="Combustível (D-1)" accent="#3b82f6" />
          <IndicatorCard icon={TrendingUp} label="Lucro / Litro" value={fmtBRL4(calc.lucroPorLitro)} sublabel="Lucro Bruto ÷ Volume" accent="#f97316" />
          <IndicatorCard icon={DollarSign} label="Lucro / Litro − Frete" value={fmtBRL4(calc.lucroComFrete)} sublabel={calc.frete > 0 ? `Frete: ${fmtBRL4(calc.frete)}` : 'Sem frete informado'} accent="#a855f7" />
        </div>
      </div>

      {/* ── Litros por Atendente ── */}
      <div className="rounded-2xl p-5" style={{ background: 'hsl(var(--surface-1))', border: '1px solid hsl(var(--surface-border))' }}>
        <div className="flex items-center gap-2 mb-4">
          <Users className="w-5 h-5 text-blue-400" />
          <h2 className="text-sm font-black uppercase tracking-wider text-foreground">Litros por Atendente</h2>
          <span className="ml-auto text-xs font-bold text-blue-400/80 bg-blue-400/10 px-3 py-1 rounded-full border border-blue-400/20">
            {calc.isCurrentMonth ? `${calc.daysElapsed} dias decorridos` : 'Mês fechado'}
          </span>
        </div>

        {/* Atendentes input */}
        <div className="mb-4 flex items-end gap-4">
          <div className="space-y-1.5">
            <Label className="text-xs font-medium flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-muted-foreground" />
              Quantidade de Atendentes
            </Label>
            <Input
              type="number"
              min="1"
              value={numAtendentes}
              onChange={e => setNumAtendentes(e.target.value)}
              onBlur={handleSaveAtendentes}
              onKeyDown={e => { if (e.key === 'Enter') e.target.blur(); }}
              placeholder="Ex: 6"
              className="font-mono max-w-[200px]"
            />
            <p className="text-[10px] text-muted-foreground">Salvo automaticamente para {getMonthName(month)} {year}</p>
          </div>
          {calc.atendentes > 0 && (
            <div className="text-xs text-muted-foreground pb-2.5">
              <span className="font-bold text-foreground">{calc.atendentes}</span> atendente{calc.atendentes > 1 ? 's' : ''}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <IndicatorCard
            icon={TrendingUp}
            label="Média Atual / Atendente"
            value={calc.atendentes > 0 ? `${fmtNum(calc.mediaAtualPorAtendente, 0)} L` : '—'}
            sublabel={calc.atendentes > 0 ? `${fmtNum(calc.totalFuel, 0)} L ÷ ${calc.atendentes}` : 'Informe a quantidade de atendentes'}
            accent="#3b82f6"
          />
          <IndicatorCard
            icon={Target}
            label="Estimativa (Meta) / Atendente"
            value={calc.atendentes > 0 ? `${fmtNum(calc.estimativaPorAtendente, 0)} L` : '—'}
            sublabel={calc.atendentes > 0 ? `${fmtNum(calc.fuelGoal, 0)} L ÷ ${calc.atendentes}` : 'Meta dividida por atendente'}
            accent="#f97316"
          />
          <IndicatorCard
            icon={Calculator}
            label="Projeção / Atendente"
            value={calc.atendentes > 0 ? `${fmtNum(calc.projecaoPorAtendente, 0)} L` : '—'}
            sublabel={calc.atendentes > 0 ? `${fmtNum(calc.projectedFuel, 0)} L proj. ÷ ${calc.atendentes}` : 'Tendência dividida por atendente'}
            accent="#10b981"
          />
        </div>

        {/* Summary comparison */}
        {calc.atendentes > 0 && (
          <div className="mt-4 rounded-xl p-4" style={{ background: 'hsl(var(--surface-2))', border: '1px solid hsl(var(--surface-border))' }}>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-1">Volume Atual</p>
                <p className="text-lg font-black font-mono text-blue-400">{fmtNum(calc.totalFuel, 0)} L</p>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-1">Meta Combustível</p>
                <p className="text-lg font-black font-mono text-orange-400">{fmtNum(calc.fuelGoal, 0)} L</p>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-1">Projeção</p>
                <p className="text-lg font-black font-mono text-emerald-400">{fmtNum(calc.projectedFuel, 0)} L</p>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-1">% Atingido</p>
                <p className="text-lg font-black font-mono" style={{ color: calc.totalFuel >= calc.fuelGoal ? '#10b981' : '#f97316' }}>
                  {calc.fuelGoal > 0 ? fmtNum((calc.totalFuel / calc.fuelGoal) * 100, 1) : '—'}%
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}