import { RULES } from '@/lib/tutorialData';

export default function RulesCard() {
  return (
    <div className="space-y-2.5">
      {RULES.map((rule) => (
        <div
          key={rule.title}
          className="rounded-2xl p-4"
          style={{ background: 'hsl(var(--surface-2))', border: '1px solid hsl(var(--surface-border))' }}
        >
          <p className="text-[10px] font-black uppercase tracking-[0.2em] text-foreground">{rule.title}</p>
          <p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">{rule.text}</p>
        </div>
      ))}
    </div>
  );
}