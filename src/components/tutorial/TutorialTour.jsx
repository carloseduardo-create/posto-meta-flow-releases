import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Play, Pause, RotateCcw, ChevronLeft, ChevronRight, ArrowUpRight } from 'lucide-react';
import { MODULES } from '@/lib/tutorialData';

const SLIDE_MS = 6000;

function ScreenMock({ data }) {
  const Icon = data.icon;
  return (
    <div className="rounded-xl overflow-hidden flex flex-col" style={{ background: 'hsl(var(--surface-0))', border: '1px solid hsl(var(--surface-border))' }}>
      <div className="flex items-center gap-1.5 px-3 py-2" style={{ background: 'hsl(var(--surface-3))', borderBottom: '1px solid hsl(var(--surface-border))' }}>
        <span className="w-2 h-2 rounded-full" style={{ background: '#ef4444' }} />
        <span className="w-2 h-2 rounded-full" style={{ background: '#eab308' }} />
        <span className="w-2 h-2 rounded-full" style={{ background: '#22c55e' }} />
        <span className="ml-2 text-[10px] font-mono text-muted-foreground truncate">
          {data.path === '/' ? '/dashboard' : data.path}
        </span>
      </div>

      <div className="flex-1 p-4 space-y-3">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-lg flex items-center justify-center" style={{ background: `${data.accent}26` }}>
            <Icon className="w-3.5 h-3.5" style={{ color: data.accent }} />
          </div>
          <div className="h-2.5 w-28 rounded-full" style={{ background: `${data.accent}4d` }} />
        </div>

        <div className="grid grid-cols-3 gap-2">
          {[0, 1, 2].map((i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.12 * i, duration: 0.3 }}
              className="rounded-lg p-2 space-y-1.5"
              style={{ background: 'hsl(var(--surface-2))', border: `1px solid ${data.accent}26` }}
            >
              <div className="h-1.5 w-9 rounded-full bg-foreground/10" />
              <div className="h-3 w-12 rounded" style={{ background: `${data.accent}59` }} />
            </motion.div>
          ))}
        </div>

        <div className="rounded-lg px-3 pt-3 pb-2 flex items-end gap-1.5 h-24" style={{ background: 'hsl(var(--surface-2))', border: '1px solid hsl(var(--surface-border))' }}>
          {[45, 70, 55, 92, 66, 80].map((h, i) => (
            <motion.div
              key={i}
              initial={{ height: 0 }}
              animate={{ height: `${h}%` }}
              transition={{ delay: 0.08 * i, duration: 0.45 }}
              className="flex-1 rounded-t"
              style={{ background: i === 3 ? data.accent : `${data.accent}45` }}
            />
          ))}
        </div>

        <div className="space-y-1.5 pt-1">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-1.5 rounded-full bg-foreground/10" style={{ width: `${92 - i * 16}%` }} />
          ))}
        </div>
      </div>
    </div>
  );
}

export default function TutorialTour() {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const mod = MODULES[index];

  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => setIndex((i) => (i + 1) % MODULES.length), SLIDE_MS);
    return () => clearTimeout(timer);
  }, [playing, index]);

  const goTo = (i) => {
    setIndex((i + MODULES.length) % MODULES.length);
  };

  const btn =
    'w-7 h-7 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors';

  return (
    <div className="rounded-3xl overflow-hidden" style={{ background: 'hsl(var(--surface-1))', border: '1px solid hsl(var(--surface-border))' }}>
      {/* player bar */}
      <div className="flex flex-wrap items-center gap-3 px-4 py-3" style={{ borderBottom: '1px solid hsl(var(--surface-border))' }}>
        <span className="text-[10px] font-black uppercase tracking-[0.25em]" style={{ color: mod.accent }}>
          Tour guiado
        </span>
        <span className="text-[10px] text-muted-foreground font-mono">
          Etapa {index + 1} de {MODULES.length}
        </span>
        <div className="ml-auto flex items-center gap-1">
          <button className={btn} onClick={() => goTo(index - 1)} title="Etapa anterior">
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            className="w-8 h-8 rounded-lg flex items-center justify-center text-foreground"
            style={{ background: `${mod.accent}26`, border: `1px solid ${mod.accent}59` }}
            onClick={() => setPlaying((p) => !p)}
            title={playing ? 'Pausar' : 'Reproduzir'}
          >
            {playing ? <Pause className="w-3.5 h-3.5" style={{ color: mod.accent }} /> : <Play className="w-3.5 h-3.5" style={{ color: mod.accent }} />}
          </button>
          <button className={btn} onClick={() => goTo(index + 1)} title="Próxima etapa">
            <ChevronRight className="w-4 h-4" />
          </button>
          <button className={btn} onClick={() => { setIndex(0); setPlaying(true); }} title="Reiniciar">
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* progress */}
      <div className="h-0.5" style={{ background: 'hsl(var(--surface-border))' }}>
        {playing && (
          <motion.div
            key={index}
            initial={{ width: 0 }}
            animate={{ width: '100%' }}
            transition={{ duration: SLIDE_MS / 1000, ease: 'linear' }}
            className="h-full"
            style={{ background: mod.accent }}
          />
        )}
      </div>

      <div className="grid lg:grid-cols-[230px_1fr]">
        {/* step list */}
        <div className="p-2.5 space-y-1 lg:border-r" style={{ borderColor: 'hsl(var(--surface-border))' }}>
          {MODULES.map((m, i) => {
            const active = i === index;
            return (
              <button
                key={m.id}
                onClick={() => { setIndex(i); setPlaying(false); }}
                className="w-full flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition-colors"
                style={{ background: active ? `${m.accent}1a` : 'transparent' }}
              >
                <span
                  className="w-5 h-5 rounded-lg flex items-center justify-center text-[10px] font-black flex-shrink-0"
                  style={{
                    background: active ? m.accent : 'hsl(var(--surface-3))',
                    color: active ? '#ffffff' : 'hsl(var(--text-muted))',
                  }}
                >
                  {i + 1}
                </span>
                <span
                  className="text-xs font-semibold truncate"
                  style={{ color: active ? 'hsl(var(--text-heading))' : 'hsl(var(--text-muted))' }}
                >
                  {m.label}
                </span>
              </button>
            );
          })}
        </div>

        {/* slide */}
        <AnimatePresence mode="wait">
          <motion.div
            key={mod.id}
            initial={{ opacity: 0, x: 18 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -18 }}
            transition={{ duration: 0.25 }}
            className="p-5 grid md:grid-cols-2 gap-5 items-start"
          >
            <div className="space-y-3">
              <div>
                <h3 className="text-lg font-bold text-foreground">{mod.label}</h3>
                <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{mod.tagline}</p>
              </div>
              <ol className="space-y-2">
                {mod.steps.map((step, i) => (
                  <li key={i} className="flex gap-2.5">
                    <span
                      className="w-4 h-4 rounded-full flex items-center justify-center text-[9px] font-black flex-shrink-0 mt-0.5"
                      style={{ background: `${mod.accent}26`, color: mod.accent }}
                    >
                      {i + 1}
                    </span>
                    <span className="text-xs text-foreground leading-relaxed">{step}</span>
                  </li>
                ))}
              </ol>
              <Link
                to={mod.path}
                className="inline-flex items-center gap-1.5 text-[11px] font-bold pt-1"
                style={{ color: mod.accent }}
              >
                Abrir tela
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <ScreenMock data={mod} />
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}