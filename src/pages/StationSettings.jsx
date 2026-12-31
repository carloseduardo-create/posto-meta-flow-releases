import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Fuel, Plus, Edit2, Trash2, Eye, EyeOff, Copy, Check, Lock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/lib/AuthContext';
import { useStation } from '@/lib/StationContext';

export default function StationSettings() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingStation, setEditingStation] = useState(null);
  const [form, setForm] = useState({ name: '', access_password: '', logo_url: '' });
  const [formError, setFormError] = useState('');
  const [showPasswords, setShowPasswords] = useState({});
  const [copied, setCopied] = useState(null);
  const { isAdminGeneral } = useAuth();
  const { lock } = useStation();
  const isAdmin = isAdminGeneral === true;

  const { data: stations = [], isLoading } = useQuery({
    queryKey: ['stations'],
    queryFn: () => base44.entities.Station.filter({}, 'name')
  });

  const closeDialog = () => {
    setDialogOpen(false);
    setEditingStation(null);
    setForm({ name: '', access_password: '', logo_url: '' });
    setFormError('');
  };

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.Station.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stations'] });
      closeDialog();
    },
    onError: (e) => setFormError(e?.message || 'Não foi possível criar o posto.')
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.Station.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stations'] });
      closeDialog();
    },
    onError: (e) => setFormError(e?.message || 'Não foi possível salvar o posto.')
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.Station.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['stations'] })
  });

  const handleSave = () => {
    if (!form.name || !form.access_password) return;
    setFormError('');
    if (editingStation) {
      updateMutation.mutate({ id: editingStation.id, data: form });
    } else {
      createMutation.mutate(form);
    }
  };

  const handleEdit = (station) => {
    setEditingStation(station);
    setForm({ name: station.name, access_password: station.access_password, logo_url: station.logo_url || '' });
    setFormError('');
    setDialogOpen(true);
  };

  const handleAdd = () => {
    setEditingStation(null);
    setForm({ name: '', access_password: '', logo_url: '' });
    setFormError('');
    setDialogOpen(true);
  };

  const handleDelete = (station) => {
    if (confirm(`Excluir o posto "${station.name}"?`)) {
      deleteMutation.mutate(station.id);
    }
  };

  const copyPassword = (pw, id) => {
    navigator.clipboard?.writeText(pw);
    setCopied(id);
    setTimeout(() => setCopied(null), 2000);
  };

  if (!isAdmin) {
    return (
      <div className="p-8 max-w-[900px] mx-auto text-center">
        <Lock className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
        <p className="text-muted-foreground">Acesso restrito a administradores.</p>
        <p className="text-xs text-muted-foreground mt-1">Apenas administradores podem gerenciar postos.</p>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-8 max-w-[900px] mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Gerenciar Postos</h1>
          <p className="text-sm text-muted-foreground mt-1">Cadastre e gerencie os postos da rede</p>
        </div>
        <div className="flex items-center gap-2">
        <Button type="button" variant="outline" onClick={() => { lock(); navigate('/'); }} className="gap-1.5">
          Voltar à seleção de postos
        </Button>
        <Button onClick={handleAdd} className="gap-1.5">
          <Plus className="w-4 h-4" />
          Novo Posto
        </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="grid gap-4">
          {Array(3).fill(0).map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}
        </div>
      ) : (
        <div className="grid gap-4">
          {stations.map(station => (
            <div key={station.id} className="flex items-center gap-4 p-5 rounded-2xl" style={{ background: 'hsl(var(--surface-2))', border: '1px solid hsl(var(--surface-border))' }}>
              <div className="w-12 h-12 rounded-xl overflow-hidden flex-shrink-0 flex items-center justify-center" style={{ background: 'hsl(220 80% 50%)' }}>
                {station.logo_url ? <img src={station.logo_url} alt={station.name} className="w-full h-full object-cover" /> : <Fuel className="w-6 h-6 text-foreground" />}
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-bold text-foreground">{station.name}</h3>
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-xs text-muted-foreground">Senha:</span>
                  <code className="text-xs font-mono text-foreground px-2 py-0.5 rounded" style={{ background: 'hsl(var(--surface-0))' }}>
                    {showPasswords[station.id] ? station.access_password : '••••••'}
                  </code>
                  <button onClick={() => setShowPasswords(s => ({ ...s, [station.id]: !s[station.id] }))} className="text-muted-foreground hover:text-foreground">
                    {showPasswords[station.id] ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                  <button onClick={() => copyPassword(station.access_password, station.id)} className="text-muted-foreground hover:text-foreground">
                    {copied === station.id ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button size="sm" variant="ghost" onClick={() => handleEdit(station)} className="text-muted-foreground hover:text-foreground">
                  <Edit2 className="w-4 h-4" />
                </Button>
                <Button size="sm" variant="ghost" onClick={() => handleDelete(station)} className="text-red-400 hover:text-red-300">
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            </div>
          ))}
          {stations.length === 0 && (
            <div className="text-center py-12 text-muted-foreground">
              <Fuel className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p className="text-sm">Nenhum posto cadastrado</p>
            </div>
          )}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={(o) => (o ? setDialogOpen(true) : closeDialog())}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingStation ? 'Editar Posto' : 'Novo Posto'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label>Nome do Posto</Label>
              <Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Ex: Posto 29" />
            </div>
            <div>
              <Label>Senha de Acesso</Label>
              <Input value={form.access_password} onChange={e => setForm(f => ({ ...f, access_password: e.target.value }))} placeholder="Ex: 2236" />
            </div>
            <div>
              <Label>URL do Logo (opcional)</Label>
              <Input value={form.logo_url} onChange={e => setForm(f => ({ ...f, logo_url: e.target.value }))} placeholder="https://..." />
            </div>
            {formError && <p className="text-xs text-red-400">{formError}</p>}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={closeDialog}>Cancelar</Button>
            <Button onClick={handleSave} disabled={!form.name || !form.access_password || createMutation.isPending || updateMutation.isPending}>
              {editingStation ? 'Salvar' : 'Criar Posto'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}