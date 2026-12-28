import { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQueryClient } from '@tanstack/react-query';
import { useStation } from '@/lib/StationContext';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Eye, EyeOff } from 'lucide-react';

export default function ChangeStationPasswordDialog({ open, onOpenChange, station }) {
  const { updateActiveStation } = useStation();
  const queryClient = useQueryClient();
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [error, setError] = useState('');
  const [showPw, setShowPw] = useState(false);

  const reset = () => {
    setCurrentPw('');
    setNewPw('');
    setConfirmPw('');
    setError('');
  };

  const handleSubmit = async () => {
    setError('');
    if (!station) return;
    if (station.access_password !== currentPw) {
      setError('Senha atual incorreta.');
      return;
    }
    if (!newPw || newPw.length < 3) {
      setError('A nova senha deve ter pelo menos 3 caracteres.');
      return;
    }
    if (newPw !== confirmPw) {
      setError('As senhas não coincidem.');
      return;
    }
    try {
      await base44.entities.Station.update(station.id, { access_password: newPw });
      updateActiveStation({ access_password: newPw });
      queryClient.invalidateQueries({ queryKey: ['stations'] });
      onOpenChange(false);
      reset();
    } catch (e) {
      setError('Erro ao alterar a senha. Tente novamente.');
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { onOpenChange(v); if (!v) reset(); }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Alterar Senha do Posto</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div>
            <Label>Senha Atual</Label>
            <Input type={showPw ? 'text' : 'password'} value={currentPw} onChange={e => { setCurrentPw(e.target.value); setError(''); }} placeholder="Digite a senha atual" />
          </div>
          <div>
            <Label>Nova Senha</Label>
            <Input type={showPw ? 'text' : 'password'} value={newPw} onChange={e => { setNewPw(e.target.value); setError(''); }} placeholder="Digite a nova senha" />
          </div>
          <div>
            <Label>Confirmar Nova Senha</Label>
            <Input type={showPw ? 'text' : 'password'} value={confirmPw} onChange={e => { setConfirmPw(e.target.value); setError(''); }} placeholder="Confirme a nova senha" />
          </div>
          <button onClick={() => setShowPw(s => !s)} className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1">
            {showPw ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
            {showPw ? 'Ocultar senhas' : 'Mostrar senhas'}
          </button>
          {error && <p className="text-xs text-red-400">{error}</p>}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button onClick={handleSubmit}>Alterar Senha</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}