import { Outlet } from 'react-router-dom';
import { useStation } from '@/lib/StationContext';
import StationLock from '@/pages/StationLock';

export default function StationGate() {
  const { isUnlocked, isLoading } = useStation();

  if (isLoading) {
    return (
      <div className="fixed inset-0 flex items-center justify-center" style={{ background: 'hsl(var(--surface-0))' }}>
        <div className="w-8 h-8 border-4 border-surface-border border-t-blue-500 rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!isUnlocked) return <StationLock />;
  return <Outlet />;
}