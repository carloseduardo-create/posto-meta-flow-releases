import { Outlet } from 'react-router-dom';
import AppSidebar from './AppSidebar';
import MobileNav from './MobileNav';
import UpdateDataPanel from '@/components/UpdateDataPanel';
import { isDesktopShell } from '@/lib/desktop/isDesktopShell';
import { useState } from 'react';

export default function AppLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const desktop = isDesktopShell();
  return (
    <div className="flex min-h-screen bg-background">
      <AppSidebar collapsed={collapsed} onToggle={() => setCollapsed(c => !c)} />
      <main className="flex-1 overflow-auto pb-20 md:pb-0 min-w-0">
        {!desktop && <div className="sticky top-0 z-30 flex justify-end border-b bg-background/95 px-4 py-2 backdrop-blur"><UpdateDataPanel /></div>}
        <Outlet />
      </main>
      <MobileNav />
    </div>
  );
}
