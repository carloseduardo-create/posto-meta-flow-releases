import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

export default function SplashScreen({ onDone }) {
  const [visible, setVisible] = useState(true);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const start = Date.now();
    const duration = 3000;
    const interval = setInterval(() => {
      const elapsed = Date.now() - start;
      // Movimento suave: acelera no início e desacelera perto do fim.
      const linear = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - linear, 2.2);
      setProgress(eased * 100);
      if (linear >= 1) clearInterval(interval);
    }, 16);

    const timer = setTimeout(() => {
      setVisible(false);
      setTimeout(onDone, 600);
    }, 3400);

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
          className="fixed inset-0 z-[9999] flex flex-col items-center justify-end overflow-hidden"
          style={{ background: '#050a16' }}
        >
          <img
            src="./brand/posto-meta-flow-splash.webp"
            alt="Posto Meta Flow"
            className="absolute inset-0 h-full w-full object-cover"
          />

          <div
            className="relative z-10 w-full flex flex-col items-center pb-10 px-8 gap-3"
            style={{ background: 'linear-gradient(180deg, transparent, rgba(3,8,20,.78))' }}
          >
            <span
              className="text-sm sm:text-base font-semibold tracking-wide"
              style={{
                color: '#fff',
                textShadow: '0 0 10px rgba(25,201,255,.55), 0 1px 5px rgba(0,0,0,.9)',
              }}
            >
              Carregando o sistema...
            </span>

            <div
              className="w-full max-w-md rounded-full overflow-hidden"
              style={{
                height: 9,
                background: 'rgba(8,18,38,.88)',
                border: '1px solid rgba(190,215,255,.72)',
                boxShadow: '0 0 10px rgba(25,201,255,.22), inset 0 1px 3px rgba(0,0,0,.8)',
              }}
              role="progressbar"
              aria-label="Carregando o sistema"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(progress)}
            >
              <motion.div
                className="h-full rounded-full relative overflow-hidden"
                style={{
                  width: `${progress}%`,
                  background: 'linear-gradient(90deg, #ff8a00 0%, #ffd21f 48%, #ff9b16 100%)',
                  boxShadow: '0 0 12px rgba(255,174,24,.9), 0 0 22px rgba(255,174,24,.45)',
                }}
              >
                <motion.div
                  className="absolute inset-y-0 w-1/3"
                  style={{
                    background: 'linear-gradient(90deg, transparent, rgba(255,255,255,.9), transparent)',
                  }}
                  animate={{ x: ['-120%', '360%'] }}
                  transition={{ duration: 1.15, repeat: Infinity, ease: 'linear' }}
                />
              </motion.div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
