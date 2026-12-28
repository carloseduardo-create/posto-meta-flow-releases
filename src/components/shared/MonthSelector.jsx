import { ChevronLeft, ChevronRight } from 'lucide-react';
import { getMonthName } from '@/lib/goalUtils';

export default function MonthSelector({ month, year, onChange }) {
  const prev = () => {
    if (month === 1) onChange(12, year - 1);
    else onChange(month - 1, year);
  };
  const next = () => {
    if (month === 12) onChange(1, year + 1);
    else onChange(month + 1, year);
  };

  return (
    <div className="flex items-center gap-1 rounded-xl px-1 py-1" style={{ background: 'hsl(var(--surface-2))', border: '1px solid hsl(var(--surface-border))' }}>
      <button
        onClick={prev}
        className="p-1.5 rounded-lg transition-colors hover:bg-foreground/5 text-muted-foreground hover:text-foreground"
      >
        <ChevronLeft className="w-3.5 h-3.5" />
      </button>
      <span className="text-xs font-bold text-foreground px-2 min-w-[100px] text-center uppercase tracking-wider">
        {getMonthName(month)} {year}
      </span>
      <button
        onClick={next}
        className="p-1.5 rounded-lg transition-colors hover:bg-foreground/5 text-muted-foreground hover:text-foreground"
      >
        <ChevronRight className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}