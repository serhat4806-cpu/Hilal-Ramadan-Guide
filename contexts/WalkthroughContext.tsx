import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, ReactNode } from 'react';
import { isWalkthroughNeeded, markWalkthroughCompleted } from '@/lib/walkthrough';
import { WalkthroughModal } from '@/components/WalkthroughModal';
import { logError } from '@/lib/logger';

interface WalkthroughContextValue {
  openWalkthrough: () => void;
}

const WalkthroughContext = createContext<WalkthroughContextValue | null>(null);

interface WalkthroughProviderProps {
  children: ReactNode;
  splashDone: boolean;
}

export function WalkthroughProvider({ children, splashDone }: WalkthroughProviderProps) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!splashDone) return;
    isWalkthroughNeeded()
      .then(needed => { if (needed) setVisible(true); })
      .catch(e => logError('WalkthroughContext:check', e));
  }, [splashDone]);

  const openWalkthrough = useCallback(() => {
    setVisible(true);
  }, []);

  const handleDismiss = useCallback(() => {
    setVisible(false);
    markWalkthroughCompleted().catch(e => logError('WalkthroughContext:markCompleted', e));
  }, []);

  const value = useMemo(() => ({ openWalkthrough }), [openWalkthrough]);

  return (
    <WalkthroughContext.Provider value={value}>
      {children}
      <WalkthroughModal visible={visible} onDismiss={handleDismiss} />
    </WalkthroughContext.Provider>
  );
}

export function useWalkthrough() {
  const ctx = useContext(WalkthroughContext);
  if (!ctx) throw new Error('useWalkthrough must be used within WalkthroughProvider');
  return ctx;
}
