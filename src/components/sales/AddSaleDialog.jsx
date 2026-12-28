import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Fuel, Droplets, FlaskConical, Package, DollarSign, Gift } from 'lucide-react';

const fields = [
  { key: 'fuel_sale', label: 'Combustível (litros)', icon: Fuel, placeholder: '0.00' },
  { key: 'additives_sale', label: 'Aditivos (un)', icon: FlaskConical, placeholder: '0' },
  { key: 'arla_sale', label: 'ARLA', icon: Droplets, placeholder: '0.00' },
  { key: 'aggregates_sale', label: 'Agregados', icon: Package, placeholder: '0.00' },
  { key: 'gross_profit', label: 'Lucro Bruto', icon: DollarSign, placeholder: '0.00' },
];

export default function AddSaleDialog({ open, onOpenChange, date, existingSale, onSave, isAutoSkip }) {
  const [formData, setFormData] = useState(() => ({
    fuel_sale: existingSale?.fuel_sale || '',
    additives_sale: existingSale?.additives_sale || '',
    arla_sale: existingSale?.arla_sale || '',
    aggregates_sale: existingSale?.aggregates_sale || '',
    gross_profit: existingSale?.gross_profit || '',
    additives_donation: existingSale?.additives_donation || false,
  }));

  const handleSave = () => {
    onSave({
      fuel_sale: parseFloat(formData.fuel_sale) || 0,
      additives_sale: parseFloat(formData.additives_sale) || 0,
      arla_sale: parseFloat(formData.arla_sale) || 0,
      aggregates_sale: parseFloat(formData.aggregates_sale) || 0,
      gross_profit: parseFloat(formData.gross_profit) || 0,
      additives_donation: formData.additives_donation,
    });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold">
            {existingSale ? 'Editar' : 'Registrar'} Vendas — {date}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-2">
          {fields.map(f => (
            <div key={f.key} className="space-y-1.5">
              <Label className="text-xs font-medium flex items-center gap-1.5">
                <f.icon className="w-3.5 h-3.5 text-muted-foreground" />
                {f.label}
              </Label>
              <Input
                type="number"
                step="0.01"
                placeholder={f.placeholder}
                value={formData[f.key]}
                onChange={e => setFormData(prev => ({ ...prev, [f.key]: e.target.value }))}
                className="font-mono"
              />
            </div>
          ))}
          <div className="flex items-center gap-3 pt-2 border-t border-border">
            <Checkbox
              id="donation"
              checked={formData.additives_donation}
              onCheckedChange={v => setFormData(prev => ({ ...prev, additives_donation: v }))}
              disabled={isAutoSkip}
            />
            <Label htmlFor="donation" className="text-xs flex items-center gap-1.5 cursor-pointer">
              <Gift className="w-3.5 h-3.5 text-accent" />
              Dia de doação (aditivos não somam)
              {isAutoSkip && <span className="text-muted-foreground ml-1">(auto: 1ª sexta)</span>}
            </Label>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button onClick={handleSave}>Salvar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}