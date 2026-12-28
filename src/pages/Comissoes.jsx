import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useStation } from '@/lib/StationContext';
import { Droplets, Award, DollarSign, TrendingUp, Target, BarChart3, Fuel } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { getDaysInMonth, getMonthName, isFirstFridayOfMonth } from '@/lib/goalUtils';
import MonthSelector from '@/components/shared/MonthSelector';

const ARLA_RATE = 0.04;

const ADDITIVES_TIERS = [
{ min: 150, rate: 2.00, label: '150%+', desc: 'Acima de 150% da meta' },
{ min: 100, rate: 1.00, label: '100%', desc: '100% a 149% da meta' },
{ min: 85, rate: 0.75, label: '85%', desc: '85% a 99% da meta' },
{ min: 0, rate: 0, label: '—', desc: 'Abaixo de 85% (sem comissão)' }];


function getAdditivesTier(pct) {
  return ADDITIVES_TIERS.find((t) => pct >= t.min) || ADDITIVES_TIERS[ADDITIVES_TIERS.length - 1];
}

const FUEL_COMMISSION_TIERS = [
{ rate: 0.0015, desc: 'Combustível ≥ 100% e Lucro Bruto ≥ 75%' },
{ rate: 0.0010, desc: 'Combustível ≥ 90% e Lucro Bruto ≥ 95%' },
{ rate: 0.0007, desc: 'Combustível ≥ 100% mas Lucro Bruto < 75%' }];


function getFuelCommissionRate(fuelPct, profitPct) {
  if (fuelPct >= 100) {
    if (profitPct < 75) return 0.0007;
    return 0.0015;
  }
  if (fuelPct >= 90 && profitPct >= 95) return 0.0010;
  return 0;
}

const fmtBRL = (n) => (n || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 2 });
const fmtNum = (n, d = 0) => (n || 0).toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d });
const fmtPct = (n) => (n || 0).toFixed(1) + '%';

function Card({ icon: Icon, label, value, sublabel, accent }) {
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
    </div>);

}

function ProgressBar({ achievement, markers, max = 100 }) {
  const pct = Math.min(achievement / max * 100, 100);
  return (
    <div className="mt-4">
      <div className="flex justify-between text-[10px] mb-1.5" style={{ position: 'relative' }}>
        <span className="text-muted-foreground">0%</span>
        {markers.map((m, i) =>
        <span key={i} style={{ color: achievement >= m ? m.color || '#10b981' : '#64748b' }} className="font-bold">{m.label}</span>
        )}
      </div>
      <div className="relative h-2.5 rounded-full overflow-hidden" style={{ background: 'hsl(var(--surface-0))' }}>
        {markers.filter((m) => m.value).map((m, i) =>
        <div key={i} className="absolute top-0 bottom-0 w-px bg-slate-600 z-10" style={{ left: `${m.value / max * 100}%` }} />
        )}
        <div className="h-full rounded-full transition-all" style={{
          width: `${pct}%`,
          background: achievement >= (markers.find((m) => m.value === 100)?.value || 100) ? '#10b981' : '#00F0FF'
        }} />
      </div>
    </div>);

}

export default function Comissoes() {
  const { activeStation } = useStation();
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());

  const { data: goals = [], isLoading: goalsLoading } = useQuery({
    queryKey: ['monthly-goals-comissoes', activeStation?.id, month, year],
    queryFn: () => base44.entities.MonthlyGoal.filter({ station_id: activeStation?.id, month, year }),
    enabled: !!activeStation?.id
  });

  const { data: sales = [], isLoading: salesLoading } = useQuery({
    queryKey: ['daily-sales-comissoes', activeStation?.id, month, year],
    queryFn: () => base44.entities.DailySale.filter({ station_id: activeStation?.id, month, year }),
    enabled: !!activeStation?.id
  });

  const goal = goals[0] || {};
  const isLoading = goalsLoading || salesLoading;

  const calc = useMemo(() => {
    const daysInMonth = getDaysInMonth(month, year);
    const isCurrentMonth = month === now.getMonth() + 1 && year === now.getFullYear();
    const daysElapsed = isCurrentMonth ? now.getDate() - 1 : new Date(year, month - 1, 1) < now ? daysInMonth : 0;

    // ARLA
    const arlaSold = sales.reduce((sum, s) => sum + (s.arla_sale || 0), 0);
    const arlaGoal = goal.arla_goal || 0;
    const arlaActualCommission = arlaSold * ARLA_RATE;
    const arlaDailyAvg = daysElapsed > 0 ? arlaSold / daysElapsed : 0;
    const arlaProjectedSold = arlaDailyAvg * daysInMonth;
    const arlaProjectedCommission = arlaProjectedSold * ARLA_RATE;
    const arlaGoalCommission = arlaGoal * ARLA_RATE;
    const arlaAchievement = arlaGoal > 0 ? arlaSold / arlaGoal * 100 : 0;

    // Additives (exclude skip days — sexta roque / doação)
    const isSkip = (s) => s.additives_donation || s.additives_auto_skip || isFirstFridayOfMonth(s.date);
    const skipDaysCount = sales.filter(isSkip).length;
    const additivesSold = sales.filter((s) => !isSkip(s)).reduce((sum, s) => sum + (s.additives_sale || 0), 0);
    const additivesGoal = goal.additives_goal || 0;
    const dailyAdditivesGoal = additivesGoal > 0 && daysInMonth > 0 ? additivesGoal / daysInMonth : 0;
    const adjustedAdditivesGoal = Math.max(additivesGoal - dailyAdditivesGoal * skipDaysCount, 0);

    const additivesAchievement = adjustedAdditivesGoal > 0 ? additivesSold / adjustedAdditivesGoal * 100 : 0;
    const currentTier = getAdditivesTier(additivesAchievement);
    const additivesCurrentCommission = additivesSold * currentTier.rate;

    const additivesActiveDays = Math.max(1, daysInMonth - skipDaysCount);
    const additivesDailyAvg = daysElapsed > 0 ? additivesSold / daysElapsed : 0;
    const additivesProjectedSold = additivesDailyAvg * additivesActiveDays;
    const additivesProjectedAchievement = adjustedAdditivesGoal > 0 ? additivesProjectedSold / adjustedAdditivesGoal * 100 : 0;
    const projectedTier = getAdditivesTier(additivesProjectedAchievement);
    const additivesProjectedCommission = additivesProjectedSold * projectedTier.rate;

    const ifGoalMetCommission = adjustedAdditivesGoal * 1.00;
    const if150Commission = adjustedAdditivesGoal * 1.5 * 2.00;

    // Fuel commission (Gerente) — based on fuel volume + gross profit achievement
    const fuelSold = sales.reduce((sum, s) => sum + (s.fuel_sale || 0), 0);
    const fuelGoal = goal.fuel_goal || 0;
    const fuelAchievement = fuelGoal > 0 ? fuelSold / fuelGoal * 100 : 0;
    const profitSold = sales.reduce((sum, s) => sum + (s.gross_profit || 0), 0);
    const profitGoal = goal.gross_profit_goal || 0;
    const profitAchievement = profitGoal > 0 ? profitSold / profitGoal * 100 : 0;
    const fuelRate = getFuelCommissionRate(fuelAchievement, profitAchievement);
    const fuelCurrentCommission = fuelSold * fuelRate;
    const fuelDailyAvg = daysElapsed > 0 ? fuelSold / daysElapsed : 0;
    const profitDailyAvg = daysElapsed > 0 ? profitSold / daysElapsed : 0;
    const fuelProjectedSold = fuelDailyAvg * daysInMonth;
    const profitProjectedSold = profitDailyAvg * daysInMonth;
    const fuelProjectedAchievement = fuelGoal > 0 ? fuelProjectedSold / fuelGoal * 100 : 0;
    const profitProjectedAchievement = profitGoal > 0 ? profitProjectedSold / profitGoal * 100 : 0;
    const fuelProjectedRate = getFuelCommissionRate(fuelProjectedAchievement, profitProjectedAchievement);
    const fuelProjectedCommission = fuelProjectedSold * fuelProjectedRate;
    const fuelBestCaseCommission = fuelGoal * 0.0015;

    return {
      daysInMonth, daysElapsed, isCurrentMonth,
      arla: {
        sold: arlaSold, goal: arlaGoal, achievement: arlaAchievement,
        actualCommission: arlaActualCommission,
        projectedSold: arlaProjectedSold, projectedCommission: arlaProjectedCommission,
        goalCommission: arlaGoalCommission
      },
      additives: {
        sold: additivesSold, goal: additivesGoal, adjustedGoal: adjustedAdditivesGoal,
        skipDaysCount, achievement: additivesAchievement,
        currentTier, currentCommission: additivesCurrentCommission,
        projectedSold: additivesProjectedSold, projectedAchievement: additivesProjectedAchievement,
        projectedTier, projectedCommission: additivesProjectedCommission,
        ifGoalMetCommission, if150Commission
      },
      fuel: {
        sold: fuelSold, goal: fuelGoal, achievement: fuelAchievement,
        profitSold, profitGoal, profitAchievement,
        rate: fuelRate, currentCommission: fuelCurrentCommission,
        projectedSold: fuelProjectedSold, projectedAchievement: fuelProjectedAchievement,
        projectedProfitAchievement: profitProjectedAchievement,
        projectedRate: fuelProjectedRate, projectedCommission: fuelProjectedCommission,
        bestCaseCommission: fuelBestCaseCommission
      }
    };
  }, [sales, goal, month, year, now]);

  if (isLoading) {
    return (
      <div className="p-4 md:p-8 max-w-[1200px] mx-auto space-y-6">
        <div className="flex justify-between items-center">
          <Skeleton className="h-8 w-56" />
          <Skeleton className="h-8 w-32" />
        </div>
        <Skeleton className="h-64 rounded-2xl" />
        <Skeleton className="h-64 rounded-2xl" />
      </div>);

  }

  if (!goal || !goal.id) {
    return (
      <div className="p-4 md:p-8 max-w-[1200px] mx-auto">
        <div className="text-center py-20 rounded-2xl" style={{ background: 'hsl(var(--surface-2))', border: '1px solid hsl(var(--surface-border))' }}>
          <Target className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
          <p className="text-muted-foreground">Nenhuma meta configurada para {getMonthName(month)} {year}.</p>
          <p className="text-xs text-muted-foreground mt-1">Configure as metas mensais para ver as projeções de comissões.</p>
        </div>
      </div>);

  }

  const a = calc.arla;
  const ad = calc.additives;
  const f = calc.fuel;

  return (
    <div className="p-4 md:p-8 max-w-[1200px] mx-auto space-y-6 bg-background">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <div className="flex items-center gap-2">
          <DollarSign className="w-5 h-5 text-emerald-400" />
          <h1 className="text-lg font-black uppercase tracking-wider text-foreground">Projeção de Comissões</h1>
        </div>
        <MonthSelector month={month} year={year} onChange={(m, y) => {setMonth(m);setYear(y);}} />
      </div>

      {/* ── ARLA Section ── */}
      <div className="rounded-2xl p-5" style={{ background: 'hsl(var(--surface-1))', border: '1px solid hsl(var(--surface-border))' }}>
        <div className="flex items-center gap-2 mb-4">
          <Droplets className="w-5 h-5 text-cyan-400" />
          <h2 className="text-sm font-black uppercase tracking-wider text-foreground">Comissão ARLA — Equipe</h2>
          <span className="ml-auto text-xs font-black text-cyan-400 bg-cyan-400/10 px-3 py-1 rounded-full border border-cyan-400/20">
            R$ 0,04 / litro
          </span>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          <Card icon={BarChart3} label="ARLA Vendido" value={`${fmtNum(a.sold, 0)} L`} accent="#00F0FF" />
          <Card icon={Target} label="Meta ARLA" value={`${fmtNum(a.goal, 0)} L`} accent="#64748b" />
          <Card icon={TrendingUp} label="% Atingido" value={fmtPct(a.achievement)} accent={a.achievement >= 100 ? '#10b981' : '#f97316'} />
          <Card icon={DollarSign} label="Comissão Atual" value={fmtBRL(a.actualCommission)} sublabel="Pelo que já foi vendido" accent="#00F0FF" />
          <Card icon={TrendingUp} label="Projeção (Tendência)" value={fmtBRL(a.projectedCommission)} sublabel={`${fmtNum(a.projectedSold, 0)} L projetados`} accent="#f97316" />
          <Card icon={Award} label="Se Bater a Meta" value={fmtBRL(a.goalCommission)} sublabel={`${fmtNum(a.goal, 0)} L × R$ 0,04`} accent="#10b981" />
        </div>

        <ProgressBar
          achievement={a.achievement}
          markers={[{ label: 'Meta', value: 100, color: '#10b981' }]}
          max={100} />
        
      </div>

      {/* ── Additives Section ── */}
      <div className="rounded-2xl p-5" style={{ background: 'hsl(var(--surface-1))', border: '1px solid hsl(var(--surface-border))' }}>
        <div className="flex items-center gap-2 mb-4">
          <Award className="w-5 h-5 text-amber-400" />
          <h2 className="text-sm font-black uppercase tracking-wider text-foreground">Comissão Aditivos — Gerente</h2>
          <span className="ml-auto text-xs font-bold text-amber-400/80 bg-amber-400/10 px-3 py-1 rounded-full border border-amber-400/20">
            Sexta Roque não contabilizada
          </span>
        </div>

        {/* Tier table */}
        <div className="rounded-xl overflow-hidden mb-4" style={{ border: '1px solid hsl(var(--surface-border))' }}>
          <table className="w-full">
            <thead>
              <tr style={{ background: 'hsl(var(--surface-3))' }}>
                <th className="text-left p-2.5 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Faixa de Atingimento</th>
                <th className="text-center p-2.5 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Valor por Aditivo</th>
              </tr>
            </thead>
            <tbody>
              {ADDITIVES_TIERS.filter((t) => t.min > 0).map((tier, i) => {
                const isActive = ad.achievement >= tier.min && (i === 0 || ad.achievement < ADDITIVES_TIERS[i - 1].min);
                return (
                  <tr key={i} style={{
                    background: isActive ? `${tier.min === 150 ? 'rgba(16,185,129,0.08)' : tier.min === 100 ? 'rgba(234,179,8,0.08)' : 'rgba(249,115,22,0.08)'}` : i % 2 === 0 ? 'hsl(var(--surface-2))' : 'hsl(var(--surface-1))',
                    borderTop: '1px solid hsl(var(--surface-border))'
                  }}>
                    <td className="p-2.5 text-xs font-bold text-foreground flex items-center gap-2">
                      {isActive && <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />}
                      {tier.desc}
                    </td>
                    <td className="p-2.5 text-center text-sm font-black font-mono" style={{ color: tier.min === 150 ? '#10b981' : tier.min === 100 ? '#eab308' : '#f97316' }}>
                      R$ {tier.rate.toFixed(2)}
                    </td>
                  </tr>);

              })}
            </tbody>
          </table>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          <Card icon={BarChart3} label="Aditivos Vendidos" value={`${fmtNum(ad.sold, 0)} un`} sublabel={`${ad.skipDaysCount} ${ad.skipDaysCount === 1 ? 'dia excluído' : 'dias excluídos'} (sexta/doação)`} accent="#f97316" />
          <Card icon={Target} label="Meta Ajustada" value={`${fmtNum(ad.adjustedGoal, 0)} un`} sublabel={`Meta original: ${fmtNum(ad.goal, 0)}`} accent="#64748b" />
          <Card icon={TrendingUp} label="% Atingido" value={fmtPct(ad.achievement)} accent={ad.achievement >= 100 ? '#10b981' : ad.achievement >= 85 ? '#eab308' : '#f97316'} />
          <Card icon={Award} label="Faixa Atual" value={ad.currentTier.label} sublabel={`R$ ${ad.currentTier.rate.toFixed(2)} / aditivo`} accent="#eab308" />
          <Card icon={DollarSign} label="Comissão Atual" value={fmtBRL(ad.currentCommission)} sublabel={`${fmtNum(ad.sold, 0)} un × R$ ${ad.currentTier.rate.toFixed(2)}`} accent="#f97316" />
          <Card icon={TrendingUp} label="Projeção (Tendência)" value={fmtBRL(ad.projectedCommission)} sublabel={`Faixa projetada: ${ad.projectedTier.label} (${fmtPct(ad.projectedAchievement)})`} accent="#00F0FF" />
          <Card icon={Target} label="Se Bater 100%" value={fmtBRL(ad.ifGoalMetCommission)} sublabel={`${fmtNum(ad.adjustedGoal, 0)} un × R$ 1,00`} accent="#eab308" />
          <Card icon={Award} label="Se Bater 150%" value={fmtBRL(ad.if150Commission)} sublabel={`${fmtNum(ad.adjustedGoal * 1.5, 0)} un × R$ 2,00`} accent="#10b981" />
        </div>

        <ProgressBar
          achievement={ad.achievement}
          markers={[
          { label: '85%', value: 85, color: '#f97316' },
          { label: '100%', value: 100, color: '#eab308' },
          { label: '150%', value: 150, color: '#10b981' }]
          }
          max={150} />
        
      </div>

      {/* ── Fuel Commission Section ── */}
      <div className="rounded-2xl p-5" style={{ background: 'hsl(var(--surface-1))', border: '1px solid hsl(var(--surface-border))' }}>
        <div className="flex items-center gap-2 mb-4">
          <Fuel className="w-5 h-5 text-blue-400" />
          <h2 className="text-sm font-black uppercase tracking-wider text-foreground">Comissão Combustível — Gerente</h2>
          <span className="ml-auto text-xs font-bold text-blue-400/80 bg-blue-400/10 px-3 py-1 rounded-full border border-blue-400/20">
            Volume + Lucro
          </span>
        </div>

        {/* Tier table */}
        <div className="rounded-xl overflow-hidden mb-4" style={{ border: '1px solid hsl(var(--surface-border))' }}>
          <table className="w-full">
            <thead>
              <tr style={{ background: 'hsl(var(--surface-3))' }}>
                <th className="text-left p-2.5 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Cenário</th>
                <th className="text-center p-2.5 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Valor por Litro</th>
              </tr>
            </thead>
            <tbody>
              {FUEL_COMMISSION_TIERS.map((tier, i) => {
                const isActive = f.rate === tier.rate;
                return (
                  <tr key={i} style={{
                    background: isActive ? 'rgba(59,130,246,0.08)' : i % 2 === 0 ? 'hsl(var(--surface-2))' : 'hsl(var(--surface-1))',
                    borderTop: '1px solid hsl(var(--surface-border))'
                  }}>
                    <td className="p-2.5 text-xs font-bold text-foreground flex items-center gap-2">
                      {isActive && <span className="w-1.5 h-1.5 rounded-full bg-blue-400" />}
                      {tier.desc}
                    </td>
                    <td className="p-2.5 text-center text-sm font-black font-mono text-blue-400">
                      R$ {tier.rate.toFixed(4)}
                    </td>
                  </tr>);

              })}
            </tbody>
          </table>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          <Card icon={BarChart3} label="Combustível Vendido" value={`${fmtNum(f.sold, 0)} L`} accent="#3b82f6" />
          <Card icon={Target} label="Meta Combustível" value={`${fmtNum(f.goal, 0)} L`} accent="#64748b" />
          <Card icon={TrendingUp} label="% Combustível" value={fmtPct(f.achievement)} accent={f.achievement >= 100 ? '#10b981' : '#f97316'} />
          <Card icon={DollarSign} label="Lucro Bruto" value={fmtBRL(f.profitSold)} accent="#94a3b8" />
          <Card icon={TrendingUp} label="% Lucro Bruto" value={fmtPct(f.profitAchievement)} accent={f.profitAchievement >= 95 ? '#10b981' : f.profitAchievement >= 75 ? '#eab308' : '#ef4444'} />
          <Card icon={Award} label="Faixa Atual" value={f.rate > 0 ? `R$ ${f.rate.toFixed(4)}` : '—'} sublabel={f.rate > 0 ? 'por litro' : 'Não qualificado'} accent="#3b82f6" />
          <Card icon={DollarSign} label="Comissão Atual" value={fmtBRL(f.currentCommission)} sublabel={`${fmtNum(f.sold, 0)} L × R$ ${f.rate.toFixed(4)}`} accent="#3b82f6" />
          <Card icon={TrendingUp} label="Projeção (Tendência)" value={fmtBRL(f.projectedCommission)} sublabel={`Comb: ${fmtPct(f.projectedAchievement)} • Lucro: ${fmtPct(f.projectedProfitAchievement)}`} accent="#f97316" />
          <Card icon={Award} label="Melhor Cenário" value={fmtBRL(f.bestCaseCommission)} sublabel="100% comb. + lucro ≥ 75%" accent="#10b981" />
        </div>
      </div>
    </div>);

}