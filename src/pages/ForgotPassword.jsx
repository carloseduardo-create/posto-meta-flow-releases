import { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Fuel, Mail, ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try { await base44.auth.resetPasswordRequest(email); } catch {}
    setSent(true);
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="w-full max-w-sm space-y-8">
        <div className="text-center">
          <div className="w-14 h-14 rounded-2xl bg-primary mx-auto flex items-center justify-center mb-4">
            <Fuel className="w-7 h-7 text-primary-foreground" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight">Recuperar Senha</h1>
          <p className="text-sm text-muted-foreground mt-1">
            {sent ? 'Se o email estiver cadastrado, você receberá um link de redefinição.' : 'Informe seu email para receber o link'}
          </p>
        </div>
        {!sent ? (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label className="text-xs font-medium">Email</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="seu@email.com" className="pl-10" required />
              </div>
            </div>
            <Button type="submit" className="w-full" disabled={loading}>{loading ? 'Enviando...' : 'Enviar Link'}</Button>
          </form>
        ) : (
          <p className="text-sm text-center text-muted-foreground">Verifique sua caixa de entrada e siga as instruções.</p>
        )}
        <Link to="/login" className="flex items-center justify-center gap-1.5 text-xs text-primary hover:underline">
          <ArrowLeft className="w-3 h-3" /> Voltar ao login
        </Link>
      </div>
    </div>
  );
}