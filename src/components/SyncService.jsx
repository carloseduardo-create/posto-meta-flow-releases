import { useEffect } from 'react';
import { useAuth } from '@/lib/AuthContext';
import { startAutoSync } from '@/lib/offline/syncEngine';

export default function SyncService() {
  const { isAuthenticated, isOfflineSession, isOnlineAccountLinked } = useAuth();

  useEffect(() => {
    if (!isAuthenticated || (isOfflineSession && !isOnlineAccountLinked)) return undefined;
    return startAutoSync();
  }, [isAuthenticated, isOfflineSession, isOnlineAccountLinked]);

  return null;
}