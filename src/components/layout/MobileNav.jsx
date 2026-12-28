import { Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, TableProperties, Settings, TrendingUp, BarChart3, CalendarRange, Building2, DollarSign, Calculator, GraduationCap } from 'lucide-react';
import { useAuth } from '@/lib/AuthContext';

const navItems = [
  { path: '/', label: 'Início', icon: LayoutDashboard },
  { path: '/vendas', label: 'Vendas', icon: TableProperties },
  { path: '/analise', label: 'Análise', icon: BarChart3 },
  { path: '/comparativo', label: 'Comp.', icon: CalendarRange },
  { path: '/indicadores', label: 'Indic.', icon: Calculator },
  { path: '/projecoes', label: 'Projec.', icon: TrendingUp },
  { path: '/comissoes', label: 'Comiss.', icon: DollarSign },
  { path: '/metas', label: 'Metas', icon: Settings },
  { path: '/postos', label: 'Postos', icon: Building2 },
  { path: '/tutorial', label: 'Ajuda', icon: GraduationCap },
];

export default function MobileNav() {
  const location = useLocation();
  const { user, isAdminGeneral } = useAuth();
  const isAdmin = user?.role === 'admin' || isAdminGeneral;

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 z-50 px-2 py-1.5 flex justify-around"
      style={{ background: 'hsl(var(--surface-0))', borderTop: '1px solid hsl(var(--surface-border))' }}>
      {navItems.filter(item => item.path !== '/postos' || isAdmin).map(item => {
        const isActive = location.pathname === item.path;
        return (
          <Link
            key={item.path}
            to={item.path}
            className={`flex flex-col items-center gap-0.5 px-1.5 py-1.5 rounded-lg text-[9px] font-bold uppercase tracking-wider transition-colors ${
              isActive ? 'text-primary' : 'text-muted-foreground'
            }`}
          >
            <item.icon className="w-5 h-5" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}