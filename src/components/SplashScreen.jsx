import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

export default function SplashScreen({ onDone }) {
  const [visible, setVisible] = useState(true);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const start = Date.now();
    const duration = 2200;
    const interval = setInterval(() => {
      const pct = Math.min(((Date.now() - start) / duration) * 100, 100);
      setProgress(pct);
      if (pct >= 100) clearInterval(interval);
    }, 16);
    const timer = setTimeout(() => {
      setVisible(false);
      setTimeout(onDone, 600);
    }, 2600);
    return () => { clearInterval(interval); clearTimeout(timer); };
  }, [onDone]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div initial={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.6 }}
          className="fixed inset-0 z-[9999] flex flex-col items-center justify-end overflow-hidden"
          style={{ background: '#050a16' }}>
          <img src="./brand/posto-meta-flow-splash.svg" alt="Posto Meta Flow"
            className="absolute inset-0 h-full w-full object-cover" />
          <div className="relative z-10 w-full flex flex-col items-center pb-10 px-8 gap-3"
            style={{ background: 'linear-gradient(180deg, transparent, rgba(3,8,20,.72))' }}>
            <div className="flex items-center gap-1.5 mb-1">
              {[0, 1, 2].map(i => <motion.div key={i} className="w-1.5 h-1.5 rounded-full bg-white/80"
                animate={{ opacity: [0.3, 1, 0.3], scale: [0.8, 1.2, 0.8] }}
                transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.2 }} />)}
            </div>
            <div className="w-full max-w-xs rounded-full overflow-hidden" style={{ height: 4, background: 'rgba(255,255,255,0.18)' }}>
              <motion.div className="h-full rounded-full" style={{ width: `${progress}%`,
                background: 'linear-gradient(90deg, #19c9ff, #ff9a2f)', boxShadow: '0 0 12px rgba(25,201,255,.8)' }} />
            </div>
            <span className="text-[11px] font-mono font-bold tracking-widest" style={{ color: 'rgba(255,255,255,.7)' }}>
              {Math.round(progress)}%
            </span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
