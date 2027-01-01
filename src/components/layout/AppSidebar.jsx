import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, TableProperties, Settings, LogOut, ChevronLeft, ChevronRight, TrendingUp, BarChart3, CalendarRange, Building2, DollarSign, Sun, Moon, Calculator, GraduationCap, RefreshCw, Power } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useStation } from '@/lib/StationContext';
import { useAuth } from '@/lib/AuthContext';
import ChangeStationPasswordDialog from '@/components/ChangeStationPasswordDialog';
import { useTheme } from '@/lib/ThemeContext';
import { isDesktopShell } from '@/lib/desktop/isDesktopShell';

const navItems = [
{ path: '/', label: 'Dashboard', icon: LayoutDashboard },
{ path: '/vendas', label: 'Vendas Diárias', icon: TableProperties },
{ path: '/projecoes', label: 'Projeções', icon: TrendingUp },
{ path: '/comissoes', label: 'Comissões', icon: DollarSign },
{ path: '/analise', label: 'Análise 7 Dias', icon: BarChart3 },
{ path: '/comparativo', label: 'Comparativo', icon: CalendarRange },
{ path: '/indicadores', label: 'Indicadores', icon: Calculator },
{ path: '/postos', label: 'Gerenciar Postos', icon: Building2, admin: true },
{ path: '/metas', label: 'Configurar Metas', icon: Settings },
{ path: '/tutorial', label: 'Tutorial', icon: GraduationCap },
{ path: '/atualizacoes', label: 'Atualizações', icon: RefreshCw }];


export default function AppSidebar({ collapsed, onToggle }) {
  const location = useLocation();
  const { activeStation, lock } = useStation();
  const { user, logout, isAdminGeneral } = useAuth();
  const [pwDialogOpen, setPwDialogOpen] = useState(false);
  const isAdmin = isAdminGeneral === true;
  const desktop = isDesktopShell();
  const { theme, toggleTheme } = useTheme();

  return (
    <motion.aside
      animate={{ width: collapsed ? 64 : 240 }}
      transition={{ duration: 0.25, ease: 'easeInOut' }}
      className="hidden md:flex flex-col min-h-screen bg-sidebar text-sidebar-foreground border-r border-sidebar-border relative overflow-hidden flex-shrink-0">
      
      {/* Toggle button */}
      <button
        onClick={onToggle}
        className="absolute -right-3 top-7 z-20 w-6 h-6 rounded-full bg-sidebar-primary border-2 border-sidebar-border flex items-center justify-center hover:scale-110 transition-transform shadow-lg">
        
        {collapsed ?
        <ChevronRight className="w-3 h-3 text-white" /> :
        <ChevronLeft className="w-3 h-3 text-white" />
        }
      </button>

      {/* Logo */}
      <div className={`border-b border-sidebar-border flex-shrink-0 ${collapsed ? 'p-3' : 'p-5'}`}>
        <div className={`flex items-center ${collapsed ? 'justify-center' : 'gap-3'}`}>
          <div className="w-9 h-9 rounded-xl overflow-hidden flex-shrink-0 shadow-lg shadow-primary/30">
            <img src={activeStation?.logo_url || "https://media.base44.com/images/public/6a22aa98f249ce09d655d5d5/7b0bda4cb_Gemini_Generated_Image_year0kyear0kyear.png"} alt={activeStation?.name || 'Posto'} className="w-full h-full object-cover" />
          </div>
          <AnimatePresence>
            {!collapsed &&
            <motion.div
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={{ duration: 0.15 }}
              className="overflow-hidden">
              
                <h1 className="font-bold text-sm tracking-tight text-foreground whitespace-nowrap">{activeStation?.name || 'Posto'}</h1>
                <div className="flex items-center gap-1">
                  <button onClick={lock} className="text-[10px] text-blue-400 hover:text-blue-300 uppercase tracking-widest whitespace-nowrap">
                    Trocar Posto
                  </button>
                  <span className="text-slate-600 text-[8px]">|</span>
                  <button onClick={() => setPwDialogOpen(true)} className="text-[10px] text-amber-400 hover:text-amber-300 uppercase tracking-widest whitespace-nowrap">
                    Senha
                  </button>
                </div>
              </motion.div>
            }
          </AnimatePresence>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-2 space-y-1 mt-2">
        {navItems.filter(item => !item.admin || isAdmin).map((item) => {
          const isActive = location.pathname === item.path;
          return (
            <Link
              key={item.path}
              to={item.path}
              title={collapsed ? item.label : undefined}
              className={`relative flex items-center gap-3 rounded-xl text-sm font-medium transition-all duration-200 group
                ${collapsed ? 'justify-center p-3' : 'px-3 py-2.5'}
                ${isActive ?
              'bg-sidebar-primary/20 text-foreground' :
              'text-sidebar-foreground/60 hover:text-foreground hover:bg-sidebar-accent'}`
              }>
              
              {isActive &&
              <motion.div
                layoutId="sidebar-active"
                className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 rounded-r-full bg-sidebar-primary" />

              }
              <item.icon className={`w-4 h-4 flex-shrink-0 ${isActive ? 'text-sidebar-primary' : ''}`} />
              <AnimatePresence>
                {!collapsed &&
                <motion.span
                  initial={{ opacity: 0, width: 0 }}
                  animate={{ opacity: 1, width: 'auto' }}
                  exit={{ opacity: 0, width: 0 }}
                  transition={{ duration: 0.15 }}
                  className="overflow-hidden whitespace-nowrap">
                  
                    {item.label}
                  </motion.span>
                }
              </AnimatePresence>
            </Link>);

        })}
      </nav>

      {/* Theme + Logout */}
      <div className="p-2 border-t border-sidebar-border space-y-1">
        <button
          onClick={toggleTheme}
          title={collapsed ? (theme === 'dark' ? 'White' : 'Black') : undefined}
          className={`flex items-center gap-3 rounded-xl text-sm font-medium text-sidebar-foreground/50 hover:text-foreground hover:bg-sidebar-accent transition-all w-full
            ${collapsed ? 'justify-center p-3' : 'px-3 py-2.5'}`}>
          {theme === 'dark' ? <Sun className="w-4 h-4 flex-shrink-0" /> : <Moon className="w-4 h-4 flex-shrink-0" />}
          <AnimatePresence>
            {!collapsed &&
            <motion.span
              initial={{ opacity: 0, width: 0 }}
              animate={{ opacity: 1, width: 'auto' }}
              exit={{ opacity: 0, width: 0 }}
              transition={{ duration: 0.15 }}
              className="overflow-hidden whitespace-nowrap">
              {theme === 'dark' ? 'White' : 'Black'}
            </motion.span>
            }
          </AnimatePresence>
        </button>
        {desktop && <button
          onClick={() => window.metaFlowDesktop?.quit?.()}
          title={collapsed ? 'Fechar Sistema' : undefined}
          aria-label="Fechar Sistema"
          className={`flex items-center gap-3 rounded-xl text-sm font-semibold text-red-400 hover:text-red-300 hover:bg-red-500/10 transition-all w-full
            ${collapsed ? 'justify-center p-3' : 'px-3 py-2.5'}`}>
          <Power className="w-4 h-4 flex-shrink-0" />
          <AnimatePresence>
            {!collapsed &&
            <motion.span
              initial={{ opacity: 0, width: 0 }}
              animate={{ opacity: 1, width: 'auto' }}
              exit={{ opacity: 0, width: 0 }}
              transition={{ duration: 0.15 }}
              className="overflow-hidden whitespace-nowrap">
              Fechar Sistema
            </motion.span>
            }
          </AnimatePresence>
        </button>}
        <button
          onClick={() => logout()}
          title={collapsed ? 'Sair' : undefined}
          className={`flex items-center gap-3 rounded-xl text-sm font-medium text-sidebar-foreground/50 hover:text-foreground hover:bg-sidebar-accent transition-all w-full
            ${collapsed ? 'justify-center p-3' : 'px-3 py-2.5'}`}>
          
          <LogOut className="w-4 h-4 flex-shrink-0" />
          <AnimatePresence>
            {!collapsed &&
            <motion.span
              initial={{ opacity: 0, width: 0 }}
              animate={{ opacity: 1, width: 'auto' }}
              exit={{ opacity: 0, width: 0 }}
              transition={{ duration: 0.15 }}
              className="overflow-hidden whitespace-nowrap">
              
                Sair
              </motion.span>
            }
          </AnimatePresence>
        </button>
      </div>
      {activeStation && <ChangeStationPasswordDialog open={pwDialogOpen} onOpenChange={setPwDialogOpen} station={activeStation} />}
    </motion.aside>);

}