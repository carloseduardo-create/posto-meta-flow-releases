import { formatNumber } from '@/lib/goalUtils';
import { motion } from 'framer-motion';
import { TrendingUp, TrendingDown } from 'lucide-react';

const ACCENTS = ['#3b82f6', '#f97316', '#10b981', '#a855f7', '#f43f5e'];

export default function SummaryTable({ summaryData }) {
  if (!summaryData?.length) return null;

  return (
    <div className="rounded-2xl overflow-hidden" style={{ background: 'hsl(var(--surface-2))', border: '1px solid hsl(var(--surface-border))' }}>
      <div className="px-5 py-3 border-b border-border/50">
        <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">Resumo do Mês</h3>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr style={{ background: 'hsl(var(--surface-1))' }}>
              {['Categoria', 'Meta', 'Realizado', 'Projeção', '%'].map((h, i) => (
                <th
                  key={h}
                  className={`py-1.5 text-[10px] font-bold uppercase tracking-[0.15em] text-muted-foreground ${i === 0 ? 'text-left px-5' : 'text-right px-4'}`}
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {summaryData.map((item, i) => {
              const accent = ACCENTS[i % ACCENTS.length];
              const ok = item.percentage >= 100;
              return (
                <motion.tr
                  key={item.key}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.05 }}
                  className="border-t"
                  style={{ borderColor: 'hsl(var(--surface-border))' }}
                >
                  <td className="py-1.5 px-5">
                    <div className="flex items-center gap-2.5">
                      <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: accent, boxShadow: `0 0 6px ${accent}` }} />
                      <span className="text-xs font-semibold text-foreground">{item.label}</span>
                    </div>
                  </td>
                  <td className="py-1.5 px-4 text-right font-mono text-xs text-muted-foreground">{formatNumber(item.goal, 0)}</td>
                  <td className="py-1.5 px-4 text-right font-mono text-xs font-bold text-foreground">{formatNumber(item.sold, 0)}</td>
                  <td className="py-1.5 px-4 text-right font-mono text-xs font-bold" style={{ color: ok ? '#10b981' : '#f43f5e' }}>
                    {formatNumber(item.projection, 0)}
                  </td>
                  <td className="py-1.5 px-4 text-right">
                    <span
                      className="inline-flex items-center gap-1 text-[10px] font-black px-2.5 py-1 rounded-full"
                      style={{
                        background: ok ? 'rgba(16,185,129,0.15)' : 'rgba(239,68,68,0.15)',
                        color: ok ? '#10b981' : '#ef4444',
                        border: `1px solid ${ok ? 'rgba(16,185,129,0.3)' : 'rgba(239,68,68,0.3)'}`,
                      }}
                    >
                      {ok ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                      {formatNumber(item.percentage, 1)}%
                    </span>
                  </td>
                </motion.tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}