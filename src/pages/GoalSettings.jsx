import { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Target, Edit2, Plus, Fuel, FlaskConical, Droplets, Package, DollarSign } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { getMonthName, formatNumber, getDaysInMonth } from '@/lib/goalUtils';
import MonthSelector from '@/components/shared/MonthSelector';
import GoalSettingsDialog from '@/components/goals/GoalSettingsDialog';
import { useStation } from '@/lib/StationContext';
import { motion } from 'framer-motion';

const goalMeta = [
{ key: 'fuel_goal', label: 'Combustível', icon: Fuel, color: 'bg-primary' },
{ key: 'additives_goal', label: 'Aditivos', icon: FlaskConical, color: 'bg-accent' },
{ key: 'arla_goal', label: 'ARLA', icon: Droplets, color: 'bg-emerald-500' },
{ key: 'aggregates_goal', label: 'Agregados', icon: Package, color: 'bg-violet-500' },
{ key: 'gross_profit_goal', label: 'Lucro Bruto', icon: DollarSign, color: 'bg-rose-500' }];


export default function GoalSettings() {
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingS10, setEditingS10] = useState(false);
  const [s10Value, setS10Value] = useState('');
  const { activeStation } = useStation();

  const queryClient = useQueryClient();

  const { data: goals = [] } = useQuery({
    queryKey: ['goals', activeStation?.id, month, year],
    queryFn: () => base44.entities.MonthlyGoal.filter({ month, year, station_id: activeStation?.id })
  });

  const goal = goals[0];

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.MonthlyGoal.create(data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['goals', activeStation?.id, month, year] })
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.MonthlyGoal.update(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['goals', activeStation?.id, month, year] })
  });

  const handleSave = (formData) => {
    if (goal) {
      updateMutation.mutate({ id: goal.id, data: formData });
    } else {
      createMutation.mutate({ ...formData, month, year, station_id: activeStation?.id });
    }
  };

  const handleSaveS10 = () => {
    const val = parseFloat(s10Value) || 0;
    if (goal) {
      updateMutation.mutate({ id: goal.id, data: { s10_monthly: val } });
    } else {
      createMutation.mutate({ month, year, station_id: activeStation?.id, s10_monthly: val });
    }
    setEditingS10(false);
  };

  const daysInMonth = getDaysInMonth(month, year);

  return (
    <div className="p-4 md:p-8 max-w-[900px] mx-auto space-y-6 text-foreground">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Configurar Metas</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Defina as metas mensais de cada categoria
          </p>
        </div>
        <MonthSelector month={month} year={year} onChange={(m, y) => {setMonth(m);setYear(y);setEditingS10(false);setS10Value('');}} />
      </div>

      <Card className="rounded-2xl">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-base">
            <Target className="w-5 h-5 text-primary" />
            Metas — {getMonthName(month)} {year}
          </CardTitle>
          <Button size="sm" variant={goal ? 'outline' : 'default'} onClick={() => setDialogOpen(true)} className="gap-1.5">
            {goal ? <Edit2 className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
            {goal ? 'Editar' : 'Definir Metas'}
          </Button>
        </CardHeader>
        <CardContent className="">
          {goal ?
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {goalMeta.map((m, i) =>
            <motion.div
              key={m.key}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className="flex items-center gap-3 p-4 rounded-xl border border-border/50 bg-surface-2">
              
                  <div className={`p-2 rounded-lg ${m.color}`}>
                    <m.icon className="w-4 h-4 text-white" />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground font-medium">{m.label}</p>
                    <p className="text-lg font-bold">{formatNumber(goal[m.key], 0)}</p>
                    <p className="text-[10px] text-muted-foreground">
                      Diária: {formatNumber((goal[m.key] || 0) / daysInMonth)}
                    </p>
                  </div>
                </motion.div>
            )}
            </div> :

          <div className="text-center py-12 text-muted-foreground">
              <Target className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p className="text-sm">Nenhuma meta definida para este mês</p>
              <p className="text-xs mt-1">Clique em "Definir Metas" para começar</p>
            </div>
          }
        </CardContent>
      </Card>

      {/* Diesel S10 — seção separada para edição frequente */}
      <Card className="rounded-2xl">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-base">
            <Droplets className="w-5 h-5 text-blue-500" />
            Diesel S10 do Mês
          </CardTitle>
          {!editingS10 && (
            <Button size="sm" variant="outline" onClick={() => { setS10Value(String(goal?.s10_monthly || '')); setEditingS10(true); }} className="gap-1.5">
              <Edit2 className="w-3.5 h-3.5" />
              {goal?.s10_monthly ? 'Alterar' : 'Definir'}
            </Button>
          )}
        </CardHeader>
        <CardContent>
          {editingS10 ? (
            <div className="flex items-center gap-3">
              <Input
                type="number"
                autoFocus
                value={s10Value}
                onChange={e => setS10Value(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') handleSaveS10(); if (e.key === 'Escape') setEditingS10(false); }}
                placeholder="Volume de Diesel S10 (litros)"
                className="font-mono max-w-xs"
              />
              <Button size="sm" onClick={handleSaveS10}>Salvar</Button>
              <Button size="sm" variant="ghost" onClick={() => setEditingS10(false)}>Cancelar</Button>
            </div>
          ) : (
            <div className="flex items-center gap-3 p-4 rounded-xl border border-border/50 bg-surface-2">
              <div className="p-2 rounded-lg bg-blue-600">
                <Droplets className="w-4 h-4 text-white" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground font-medium">Volume total do mês</p>
                <p className="text-lg font-bold">{formatNumber(goal?.s10_monthly || 0, 0)} L</p>
                <p className="text-[10px] text-muted-foreground">Usado para projeção de ARLA</p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {dialogOpen &&
      <GoalSettingsDialog
        key={`${year}-${month}-${goal?.id || 'new'}`}
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        existingGoal={goal}
        onSave={handleSave}
        monthLabel={`${getMonthName(month)} ${year}`} />
      }
      
    </div>);

}