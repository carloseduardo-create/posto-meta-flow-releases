import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Target, Fuel, FlaskConical, Droplets, Package, DollarSign } from 'lucide-react';

const goalFields = [
  { key: 'fuel_goal', label: 'Meta Combustível', icon: Fuel },
  { key: 'additives_goal', label: 'Meta Aditivos', icon: FlaskConical },
  { key: 'arla_goal', label: 'Meta ARLA', icon: Droplets },
  { key: 'aggregates_goal', label: 'Meta Agregados', icon: Package },
  { key: 'gross_profit_goal', label: 'Meta Lucro Bruto', icon: DollarSign },
];

export default function GoalSettingsDialog({ open, onOpenChange, existingGoal, onSave, monthLabel }) {
  const [formData, setFormData] = useState(() => ({
    fuel_goal: existingGoal?.fuel_goal || '',
    additives_goal: existingGoal?.additives_goal || '',
    arla_goal: existingGoal?.arla_goal || '',
    aggregates_goal: existingGoal?.aggregates_goal || '',
    gross_profit_goal: existingGoal?.gross_profit_goal || '',
  }));

  const handleSave = () => {
    onSave({
      fuel_goal: parseFloat(formData.fuel_goal) || 0,
      additives_goal: parseFloat(formData.additives_goal) || 0,
      arla_goal: parseFloat(formData.arla_goal) || 0,
      aggregates_goal: parseFloat(formData.aggregates_goal) || 0,
      gross_profit_goal: parseFloat(formData.gross_profit_goal) || 0,
    });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold flex items-center gap-2">
            <Target className="w-5 h-5 text-primary" />
            Metas — {monthLabel}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-2">
          {goalFields.map(f => (
            <div key={f.key} className="space-y-1.5">
              <Label className="text-xs font-medium flex items-center gap-1.5">
                <f.icon className="w-3.5 h-3.5 text-muted-foreground" />
                {f.label}
                {f.hint && <span className="text-muted-foreground font-normal">— {f.hint}</span>}
              </Label>
              <Input
                type="number"
                step="0.01"
                value={formData[f.key]}
                onChange={e => setFormData(prev => ({ ...prev, [f.key]: e.target.value }))}
                className="font-mono"
              />
            </div>
          ))}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button onClick={handleSave}>Salvar Metas</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}