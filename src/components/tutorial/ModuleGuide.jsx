import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, ArrowUpRight, Info } from 'lucide-react';
import { MODULES } from '@/lib/tutorialData';

export default function ModuleGuide() {
  const [open, setOpen] = useState(MODULES[0].id);

  return (
    <div className="space-y-2.5">
      {MODULES.map((mod, index) => {
        const isOpen = open === mod.id;
        const Icon = mod.icon;
        return (
          <div
            key={mod.id}
            className="rounded-2xl overflow-hidden"
            style={{
              background: 'hsl(var(--surface-2))',
              border: `1px solid ${isOpen ? `${mod.accent}59` : 'hsl(var(--surface-border))'}`,
            }}
          >
            <button
              onClick={() => setOpen(isOpen ? null : mod.id)}
              className="w-full flex items-center gap-3 px-4 py-3 text-left"
            >
              <span
                className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
                style={{ background: `${mod.accent}1f`, border: `1px solid ${mod.accent}40` }}
              >
                <Icon className="w-4 h-4" style={{ color: mod.accent }} />
              </span>
              <div className="min-w-0 flex-1">
                <span className="text-[9px] font-black uppercase tracking-[0.2em] text-muted-foreground">
                  Etapa {index + 1}
                </span>
                <p className="text-sm font-bold text-foreground truncate">{mod.label}</p>
              </div>
              <ChevronDown
                className="w-4 h-4 text-muted-foreground flex-shrink-0 transition-transform"
                style={{ transform: isOpen ? 'rotate(180deg)' : 'none' }}
              />
            </button>

            <AnimatePresence initial={false}>
              {isOpen && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="overflow-hidden"
                >
                  <div className="px-4 pb-4 space-y-3">
                    <p className="text-xs text-muted-foreground leading-relaxed">{mod.tagline}</p>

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

                    {mod.tip && (
                      <div className="flex gap-2 rounded-xl p-2.5" style={{ background: 'hsl(var(--surface-3))' }}>
                        <Info className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" style={{ color: mod.accent }} />
                        <span className="text-[11px] text-muted-foreground leading-relaxed">{mod.tip}</span>
                      </div>
                    )}

                    <Link
                      to={mod.path}
                      className="inline-flex items-center gap-1.5 text-[11px] font-bold"
                      style={{ color: mod.accent }}
                    >
                      Abrir tela
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}