import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

const COLORS = ['#3b82f6', '#f97316', '#10b981', '#a855f7', '#f43f5e'];

const CustomTooltip = ({ active, payload, label, unit, dataKeys }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl p-3 text-xs shadow-xl" style={{ background: 'hsl(var(--surface-3))', border: '1px solid hsl(var(--surface-border))' }}>
      <p className="font-bold text-foreground mb-2">{label}</p>
      {payload.map((p, i) => {
        const keyConfig = dataKeys?.find(k => k.dataKey === p.dataKey);
        const rawValue = keyConfig?.valueKey ? p.payload[keyConfig.valueKey] : null;
        const displayValue = rawValue !== null && rawValue !== undefined
          ? Number(rawValue).toLocaleString('pt-BR', { maximumFractionDigits: 1 })
          : Number(p.value).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + (unit || '');
        return (
          <div key={i} className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full" style={{ background: p.color }} />
            <span className="text-muted-foreground">{p.name}:</span>
            <span className="font-bold text-foreground">{displayValue}</span>
          </div>
        );
      })}
    </div>
  );
};

export default function PerformanceChart({ data, title, dataKeys, unit }) {
  const chartData = data.map(d => ({
    ...d,
    name: d.date ? format(new Date(d.date + 'T12:00:00'), 'dd/MM', { locale: ptBR }) : '',
  }));

  return (
    <div className="rounded-2xl p-5" style={{ background: 'hsl(var(--surface-2))', border: '1px solid hsl(var(--surface-border))' }}>
      <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 mb-4">{title}</h3>
      <ResponsiveContainer width="100%" height={240}>
        <AreaChart data={chartData} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
          <defs>
            {dataKeys.map((key, i) => (
              <linearGradient key={key.dataKey} id={`g-${key.dataKey}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={COLORS[i % COLORS.length]} stopOpacity={0.3} />
                <stop offset="95%" stopColor={COLORS[i % COLORS.length]} stopOpacity={0} />
              </linearGradient>
            ))}
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--surface-border))" vertical={false} />
          <XAxis dataKey="name" tick={{ fontSize: 9, fill: 'hsl(var(--text-muted))' }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fontSize: 9, fill: 'hsl(var(--text-muted))' }} axisLine={false} tickLine={false} width={40} tickFormatter={v => unit ? `${v}${unit}` : v} />
          <Tooltip content={<CustomTooltip unit={unit} dataKeys={dataKeys} />} />
          {dataKeys.map((key, i) => (
            <Area
              key={key.dataKey}
              type="monotone"
              dataKey={key.dataKey}
              name={key.label}
              stroke={COLORS[i % COLORS.length]}
              strokeWidth={2}
              fill={`url(#g-${key.dataKey})`}
              dot={false}
              activeDot={{ r: 4, strokeWidth: 0 }}
            />
          ))}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}