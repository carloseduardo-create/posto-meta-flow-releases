import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

export default function SplashScreen({ onDone }) {
  const [visible, setVisible] = useState(true);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    // Animate progress bar over ~2.2s
    const start = Date.now();
    const duration = 2200;
    const interval = setInterval(() => {
      const elapsed = Date.now() - start;
      const pct = Math.min((elapsed / duration) * 100, 100);
      setProgress(pct);
      if (pct >= 100) clearInterval(interval);
    }, 16);

    const timer = setTimeout(() => {
      setVisible(false);
      setTimeout(onDone, 600);
    }, 2600);

    return () => {
      clearInterval(interval);
      clearTimeout(timer);
    };
  }, [onDone]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.6 }}
          className="fixed inset-0 z-[9999] flex flex-col items-center justify-end"
          style={{ background: '#080d14' }}
        >
          {/* Background image */}
          <img
            src="https://media.base44.com/images/public/6a22aa98f249ce09d655d5d5/6b9bfe115_Gemini_Generated_Image_ze3osbze3osbze3o1.jpeg"
            alt="Rede São Roque Metas"
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              objectFit: 'cover',
            }}
          />

          {/* Loading bar at the bottom */}
          <div className="relative z-10 w-full flex flex-col items-center pb-10 px-8 gap-3">
            {/* Dots spinner */}
            <div className="flex items-center gap-1.5 mb-1">
              {[0, 1, 2].map(i => (
                <motion.div
                  key={i}
                  className="w-1.5 h-1.5 rounded-full bg-white/70"
                  animate={{ opacity: [0.3, 1, 0.3], scale: [0.8, 1.2, 0.8] }}
                  transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.2 }}
                />
              ))}
            </div>

            {/* Progress bar track */}
            <div
              className="w-full max-w-xs rounded-full overflow-hidden"
              style={{ height: 4, background: 'rgba(255,255,255,0.15)' }}
            >
              <motion.div
                className="h-full rounded-full"
                style={{
                  width: `${progress}%`,
                  background: 'linear-gradient(90deg, #00F0FF, #40E0D0)',
                  boxShadow: '0 0 8px rgba(0,240,255,0.8)',
                }}
              />
            </div>

            {/* Percentage text */}
            <span className="text-[11px] font-mono font-bold tracking-widest" style={{ color: 'rgba(255,255,255,0.45)' }}>
              {Math.round(progress)}%
            </span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}