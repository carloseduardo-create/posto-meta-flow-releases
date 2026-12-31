import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/lib/AuthContext';

const StationContext = createContext(null);
const STORAGE_KEY = 'posto_ativo';

export function StationProvider({ children }) {
  const { user, isAdminGeneral } = useAuth();
  // Somente a sessão administrativa local pode ignorar a senha do posto.
  const canAccessAllStations = isAdminGeneral === true;
  const userKey = isAdminGeneral ? 'local-admin-general' : String(user?.id || user?.email || '');
  const [activeStation, setActiveStation] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Nunca reutilizar um posto desbloqueado por outra conta na mesma sessão.
    setActiveStation(null);
    const stored = sessionStorage.getItem(STORAGE_KEY);
    if (canAccessAllStations && stored) {
      try {
        const saved = JSON.parse(stored);
        if (saved?.userKey === userKey && saved?.station?.id) setActiveStation(saved.station);
        else sessionStorage.removeItem(STORAGE_KEY);
      } catch { sessionStorage.removeItem(STORAGE_KEY); }
    } else {
      sessionStorage.removeItem(STORAGE_KEY);
    }
    setIsLoading(false);
  }, [userKey, canAccessAllStations]);

  const unlock = useCallback((station, password) => {
    if (canAccessAllStations || station.access_password === password) {
      setActiveStation(station);
      if (canAccessAllStations) sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ station, userKey }));
      else sessionStorage.removeItem(STORAGE_KEY);
      return true;
    }
    return false;
  }, [canAccessAllStations]);

  const lock = useCallback(() => {
    setActiveStation(null);
    sessionStorage.removeItem(STORAGE_KEY);
  }, []);

  const updateActiveStation = useCallback((updates) => {
    setActiveStation(prev => {
      if (!prev) return prev;
      const updated = { ...prev, ...updates };
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      return updated;
    });
  }, []);

  return (
    <StationContext.Provider value={{ activeStation, isLoading, isUnlocked: !!activeStation, unlock, lock, updateActiveStation }}>
      {children}
    </StationContext.Provider>
  );
}

export function useStation() {
  const ctx = useContext(StationContext);
  if (!ctx) throw new Error('useStation must be used within StationProvider');
  return ctx;
}