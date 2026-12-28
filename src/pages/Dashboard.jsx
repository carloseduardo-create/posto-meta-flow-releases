import { useState, useMemo } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { Fuel, FlaskConical, Droplets, Package, DollarSign } from 'lucide-react';
import { getDaysInMonth, calculateAccumulated, calculateMonthlySummary, getMonthName } from '@/lib/goalUtils';
import KPICard from '@/components/dashboard/KPICard';
import PerformanceChart from '@/components/dashboard/PerformanceChart';
import SummaryTable from '@/components/dashboard/SummaryTable';
import MonthSelector from '@/components/shared/MonthSelector';
import { Skeleton } from '@/components/ui/skeleton';
import { useStation } from '@/lib/StationContext';

export default function Dashboard() {
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const { activeStation } = useStation();

  const { data: goals = [] } = useQuery({
    queryKey: ['goals', activeStation?.id, month, year],
    queryFn: () => base44.entities.MonthlyGoal.filter({ month, year, station_id: activeStation?.id })
  });

  const { data: sales = [], isLoading } = useQuery({
    queryKey: ['sales', activeStation?.id, month, year],
    queryFn: () => base44.entities.DailySale.filter({ month, year, station_id: activeStation?.id }, 'date')
  });

  const goal = goals[0] || { month, year, fuel_goal: 0, additives_goal: 0, arla_goal: 0, aggregates_goal: 0, gross_profit_goal: 0 };
  const daysInMonth = getDaysInMonth(month, year);

  const processedSales = useMemo(() => calculateAccumulated(sales, goal, daysInMonth), [sales, goal, daysInMonth]);
  const summaryData = useMemo(() => calculateMonthlySummary(processedSales, goal), [processedSales, goal]);

  const totalSales = processedSales.reduce((acc, s) => ({
    fuel: acc.fuel + (s.fuel_sale || 0),
    additives: acc.additives + (s.skipAdditives ? 0 : s.additives_sale || 0),
    arla: acc.arla + (s.arla_sale || 0),
    aggregates: acc.aggregates + (s.aggregates_sale || 0),
    gross_profit: acc.gross_profit + (s.gross_profit || 0)
  }), { fuel: 0, additives: 0, arla: 0, aggregates: 0, gross_profit: 0 });

  const kpis = [
  { label: 'Combustível', value: totalSales.fuel, goal: goal.fuel_goal, icon: Fuel, color: 'bg-primary' },
  { label: 'Aditivos', value: totalSales.additives, goal: goal.additives_goal, icon: FlaskConical, color: 'bg-accent' },
  { label: 'ARLA', value: totalSales.arla, goal: goal.arla_goal, icon: Droplets, color: 'bg-emerald-500' },
  { label: 'Agregados', value: totalSales.aggregates, goal: goal.aggregates_goal, icon: Package, color: 'bg-violet-500' },
  { label: 'Lucro Bruto', value: totalSales.gross_profit, goal: goal.gross_profit_goal, icon: DollarSign, color: 'bg-rose-500' }];


  // Helper: % da meta atingida até aquele dia (acumulado / meta_proporcional_ao_dia)
  const pct = (accumulated, goalTotal, dayIndex, totalDays) => {
    if (!goalTotal || !totalDays) return 0;
    const dailyGoal = (goalTotal / totalDays) * (dayIndex + 1);
    return dailyGoal > 0 ? Math.round((accumulated / dailyGoal) * 100) : 0;
  };

  // % do realizado do dia em relação à meta diária proporcional — mesma escala para todas as categorias
  const dailyGoalOf = (goalTotal) => goalTotal ? goalTotal / daysInMonth : 0;

  // D-1: exclude today from chart data (only show closed days)
  const today = new Date().toISOString().split('T')[0];
  const chartData = processedSales.filter(s => s.date < today).map((s) => {
    const fuelDay  = dailyGoalOf(goal.fuel_goal);
    const addDay   = dailyGoalOf(goal.additives_goal);
    const arlaDay  = dailyGoalOf(goal.arla_goal);
    const aggDay   = dailyGoalOf(goal.aggregates_goal);
    const addSale  = s.skipAdditives ? 0 : (s.additives_sale || 0);
    return {
      date: s.date,
      fuel_sale: s.fuel_sale || 0,
      fuel_acc: s.accumulated?.fuel || 0,
      cat_fuel: fuelDay  > 0 ? Math.round(((s.fuel_sale  || 0) / fuelDay)  * 100) : 0,
      cat_add:  addDay   > 0 ? Math.round(((s.additives_sale || 0) / addDay) * 100) : 0,
      cat_arla: arlaDay  > 0 ? Math.round(((s.arla_sale  || 0) / arlaDay)  * 100) : 0,
      cat_agg:  aggDay   > 0 ? Math.round(((s.aggregates_sale || 0) / aggDay) * 100) : 0,
      // valores reais para o tooltip
      cat_fuel_val: s.fuel_sale || 0,
      cat_add_val:  s.additives_sale || 0,
      cat_arla_val: s.arla_sale || 0,
      cat_agg_val:  s.aggregates_sale || 0,
      profit: s.gross_profit || 0
    };
  });

  return (
    <div className="p-4 md:p-8 max-w-[1400px] mx-auto space-y-6 bg-background text-foreground">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Painel Inicial</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Relatório de metas — {getMonthName(month)} {year}
          </p>
        </div>
        <MonthSelector month={month} year={year} onChange={(m, y) => {setMonth(m);setYear(y);}} />
      </div>

      {/* KPIs */}
      {isLoading ?
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          {Array(5).fill(0).map((_, i) => <Skeleton key={i} className="h-36 rounded-2xl" />)}
        </div> :

      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          {kpis.map((kpi) => <KPICard key={kpi.label} {...kpi} />)}
        </div>
      }

      {/* Charts */}
      <div className="grid md:grid-cols-2 gap-4">
        <PerformanceChart
          data={chartData}
          title="Vendas Diárias de Combustível"
          dataKeys={[{ dataKey: 'fuel_sale', label: 'Venda' }]} />
        
        <PerformanceChart
          data={chartData}
          title="Saldo Acumulado Combustível"
          dataKeys={[{ dataKey: 'fuel_acc', label: 'Acumulado' }]} />
        
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <PerformanceChart
          data={chartData}
          title="Realizado por Categoria (% da Meta Diária)"
          dataKeys={[
          { dataKey: 'cat_fuel', label: 'Combustível', valueKey: 'cat_fuel_val' },
          { dataKey: 'cat_add',  label: 'Aditivos',    valueKey: 'cat_add_val' },
          { dataKey: 'cat_arla', label: 'ARLA',        valueKey: 'cat_arla_val' },
          { dataKey: 'cat_agg',  label: 'Agregados',   valueKey: 'cat_agg_val' }]
          }
          unit="%" />
        
        <PerformanceChart
          data={chartData}
          title="Lucro Bruto Diário"
          dataKeys={[{ dataKey: 'profit', label: 'Lucro' }]} />
        
      </div>

      {/* Summary Table */}
      <SummaryTable summaryData={summaryData} />
    </div>);

}