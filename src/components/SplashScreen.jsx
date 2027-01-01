import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, CheckCircle2 } from 'lucide-react';

export default function SplashScreen({ onDone }) {
  const [visible, setVisible] = useState(true);
  const [progress, setProgress] = useState(0);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const start = Date.now();
    const duration = 3000;
    const interval = setInterval(() => {
      const elapsed = Date.now() - start;
      const linear = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - linear, 2.2);
      setProgress(eased * 100);
      if (linear >= 1) {
        clearInterval(interval);
        setReady(true);
      }
    }, 16);

    const readyTimer = setTimeout(() => {
      setProgress(100);
      setReady(true);
      clearInterval(interval);
    }, 3400);

    return () => {
      clearInterval(interval);
      clearTimeout(readyTimer);
    };
  }, []);

  const startSession = () => {
    setVisible(false);
    setTimeout(onDone, 600);
  };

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
          <img src="./brand/posto-meta-flow-splash.webp" alt="Posto Meta Flow" className="absolute inset-0 h-full w-full object-cover" />
          <div className="relative z-10 w-full flex flex-col items-center pb-10 px-8 gap-3" style={{ background: 'linear-gradient(180deg, transparent, rgba(3,8,20,.82))' }}>
            <span className="text-sm sm:text-base font-semibold tracking-wide" style={{ color: '#fff', textShadow: '0 0 10px rgba(25,201,255,.55), 0 1px 5px rgba(0,0,0,.9)' }}>
              {ready ? 'Sistema pronto para iniciar' : 'Carregando o sistema...'}
            </span>
            <div className="w-full max-w-md rounded-full overflow-hidden" style={{ height: 9, background: 'rgba(8,18,38,.88)', border: '1px solid rgba(190,215,255,.72)', boxShadow: '0 0 10px rgba(25,201,255,.22), inset 0 1px 3px rgba(0,0,0,.8)' }} role="progressbar" aria-label="Carregando o sistema" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress)}>
              <motion.div className="h-full rounded-full relative overflow-hidden" style={{ width: `${progress}%`, background: 'linear-gradient(90deg, #ff8a00 0%, #ffd21f 48%, #ff9b16 100%)', boxShadow: '0 0 12px rgba(255,174,24,.9), 0 0 22px rgba(255,174,24,.45)' }}>
                {!ready && <motion.div className="absolute inset-y-0 w-1/3" style={{ background: 'linear-gradient(90deg, transparent, rgba(255,255,255,.9), transparent)' }} animate={{ x: ['-120%', '360%'] }} transition={{ duration: 1.15, repeat: Infinity, ease: 'linear' }} />}
              </motion.div>
            </div>
            <AnimatePresence>
              {ready && (
                <motion.button type="button" initial={{ opacity: 0, y: 12, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 8 }} transition={{ duration: 0.35 }} onClick={startSession} className="mt-2 inline-flex min-w-52 items-center justify-center gap-3 rounded-xl px-7 py-3.5 text-sm font-extrabold uppercase tracking-wider text-slate-950 transition-transform hover:scale-[1.03] active:scale-[.98]" style={{ background: 'linear-gradient(135deg, #ffd21f 0%, #ff9415 100%)', border: '1px solid rgba(255,239,170,.9)', boxShadow: '0 0 18px rgba(255,165,24,.48), 0 8px 24px rgba(0,0,0,.35)' }}>
                  <CheckCircle2 className="h-5 w-5" /> Iniciar Sessão <ArrowRight className="h-4 w-4" />
                </motion.button>
              )}
            </AnimatePresence>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
