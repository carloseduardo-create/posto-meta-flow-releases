import { formatNumber } from '@/lib/goalUtils';
import { TrendingUp, TrendingDown } from 'lucide-react';
import { motion } from 'framer-motion';

export default function KPICard({ label, value, goal, icon: Icon, color, percentage }) {
  const pct = percentage || (goal > 0 ? (value / goal) * 100 : 0);
  const isPositive = pct >= 100;
  const isNeutral = !value && !goal;

  // extract hex-ish accent from bg class
  const accentMap = {
    'bg-primary': '#3b82f6',
    'bg-accent': '#f97316',
    'bg-emerald-500': '#10b981',
    'bg-violet-500': '#a855f7',
    'bg-rose-500': '#f43f5e',
  };
  const accent = accentMap[color] || '#3b82f6';
  const fillPct = Math.min(pct, 100);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="relative overflow-hidden rounded-2xl p-5 group"
      style={{
        background: `linear-gradient(135deg, hsl(var(--surface-2)) 0%, hsl(var(--surface-3)) 100%)`,
        border: `1px solid ${accent}25`,
        boxShadow: `0 0 20px ${accent}10`,
      }}
    >
      {/* glow top-right */}
      <div
        className="absolute -top-6 -right-6 w-24 h-24 rounded-full opacity-20 blur-2xl pointer-events-none"
        style={{ background: accent }}
      />

      <div className="flex items-start justify-between mb-4">
        <div
          className="p-2.5 rounded-xl"
          style={{ background: `${accent}20`, border: `1px solid ${accent}40` }}
        >
          <Icon className="w-5 h-5" style={{ color: accent }} />
        </div>
        {!isNeutral && (
          <div
            className="flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-full"
            style={{
              background: isPositive ? 'rgba(16,185,129,0.15)' : 'rgba(239,68,68,0.15)',
              color: isPositive ? '#10b981' : '#ef4444',
              border: `1px solid ${isPositive ? 'rgba(16,185,129,0.3)' : 'rgba(239,68,68,0.3)'}`,
            }}
          >
            {isPositive ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
            {formatNumber(pct, 1)}%
          </div>
        )}
      </div>

      <p className="text-2xl font-black tracking-tight text-foreground">{formatNumber(value, 0)}</p>
      <p className="text-[10px] font-bold uppercase tracking-[0.2em] mt-1" style={{ color: `${accent}99` }}>
        {label}
      </p>

      <div className="mt-4">
        <div className="flex justify-between text-[10px] mb-1.5" style={{ color: `${accent}60` }}>
          <span>Meta: {formatNumber(goal, 0)}</span>
          <span>{formatNumber(fillPct, 0)}%</span>
        </div>
        {/* track */}
        <div
          className="h-1.5 rounded-full overflow-hidden"
          style={{ background: `${accent}15` }}
        >
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${fillPct}%` }}
            transition={{ duration: 1.2, ease: 'easeOut' }}
            className="h-full rounded-full"
            style={{
              background: `linear-gradient(90deg, ${accent}80, ${accent})`,
              boxShadow: `0 0 8px ${accent}`,
            }}
          />
        </div>
      </div>
    </motion.div>
  );
}