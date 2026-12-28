import React from 'react';
import { formatCellValue, getDaysInMonth } from '@/lib/goalUtils';
import { format } from 'date-fns';
import { Gift, Zap, Sun, Moon } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

// ─── category config ──────────────────────────────────────────────────────────
const CATEGORIES = [
  { key: 'fuel',        label: 'COMBUSTÍVEL', saleKey: 'fuel_sale',       goalKey: 'fuel_goal',         accent: '#3b82f6', bg: 'rgba(59,130,246,0.08)',   border: '#3b82f6' },
  { key: 'additives',   label: 'ADITIVOS',    saleKey: 'additives_sale',  goalKey: 'additives_goal',    accent: '#f97316', bg: 'rgba(249,115,22,0.08)',   border: '#f97316' },
  { key: 'arla',        label: 'ARLA',        saleKey: 'arla_sale',       goalKey: 'arla_goal',         accent: '#eab308', bg: 'rgba(234,179,8,0.08)',    border: '#eab308' },
  { key: 'aggregates',  label: 'AGREGADOS',   saleKey: 'aggregates_sale', goalKey: 'aggregates_goal',   accent: '#a855f7', bg: 'rgba(168,85,247,0.08)',   border: '#a855f7' },
  { key: 'gross_profit',label: 'LUCRO BRUTO', saleKey: 'gross_profit',    goalKey: 'gross_profit_goal', accent: '#94a3b8', bg: 'rgba(148,163,184,0.08)', border: '#94a3b8' },
];

const SUB_COLS = [
  { id: 'meta',  label: 'META' },
  { id: 'venda', label: 'VENDA' },
  { id: 'saldo', label: 'SALDO' },
  { id: 'acum',  label: 'ACUM.' },
];

const SMALL_CATS = ['fuel', 'arla', 'aggregates', 'gross_profit'];

// Cores sólidas igual Excel
const BG_GREEN  = '#00b050';
const BG_YELLOW = '#ffff00';
const BG_RED    = '#ff0000';
const TEXT_ON_COLOR = '#000000'; // texto preto sobre fundo colorido

// Saldo: amarelo negativo, verde positivo
function saldoBg(value) {
  if (value == null || isNaN(value)) return null;
  if (value > 0) return BG_GREEN;
  if (value < 0) return BG_YELLOW;
  return null;
}

// Acum: vermelho negativo, verde positivo
function acumBg(value) {
  if (value == null || isNaN(value)) return null;
  if (value > 0) return BG_GREEN;
  if (value < 0) return BG_RED;
  return null;
}

function numCell(value, catKey, signed = false, accent = null, isDonation = false) {
  if (value == null || isNaN(value) || (!signed && value === 0)) {
    return <span style={{ color: '#888' }}>—</span>;
  }
  const neg = value < 0;
  const pos = value > 0;
  let color;
  if (isDonation) color = '#b45309';
  else if (signed) color = TEXT_ON_COLOR; // sobre fundo colorido, sempre preto
  else if (accent) color = accent;
  else color = 'inherit';

  const formatted = signed
    ? (pos ? '+' : '') + formatCellValue(value, catKey)
    : formatCellValue(value, catKey);

  const fontSize = SMALL_CATS.includes(catKey) ? '9px' : '11px';

  return (
    <span className="font-mono font-bold whitespace-nowrap" style={{ fontSize, color }}>
      {formatted}
    </span>
  );
}

function pctCell(value, isAcum = false) {
  if (value == null || isNaN(value)) return <span style={{ color: '#888' }}>—</span>;
  const sign = value > 0 ? '+' : '';
  return (
    <span className="font-mono font-bold whitespace-nowrap" style={{ fontSize: '10px', color: TEXT_ON_COLOR }}>
      {sign}{value.toFixed(1)}%
    </span>
  );
}

// Cell padding — minimal horizontal, fixed height to prevent row overlap in exports
const P = { padding: '0 1px', height: '20px', lineHeight: '20px', borderBottom: '1px solid transparent' };

// ─── THEMES ──────────────────────────────────────────────────────────────────
const THEMES = {
  dark: {
    wrap:         { background: '#1a1a1a', border: '1px solid #333' },
    headerBar:    { borderBottom: '1px solid #333', background: '#111' },
    headerTxt:    '#ffffff',
    monthTxt:     '#aaaaaa',
    thDate:       { background: '#222', borderRight: '2px solid #444', color: '#ffffff' },
    thStatus:     { background: '#222', borderLeft: '2px solid #444', color: '#aaaaaa' },
    thSub:        (si, cat) => ({ background: '#1e1e1e', borderLeft: si === 0 ? `2px solid ${cat.border}` : '1px solid #333', color: si === 0 ? cat.accent : '#888' }),
    rowBg:        (isToday, isWeekend, i) => isToday ? '#1e2a3a' : i % 2 === 0 ? '#1a1a1a' : '#1f1f1f',
    rowHover:     '#2a2a2a',
    rowBorder:    '1px solid #2a2a2a',
    tdDate:       (isToday) => ({ background: isToday ? '#1e2a3a' : '#222', borderRight: '2px solid #444', color: '#ffffff' }),
    tdDateTodayColor: '#60a5fa',
    tdDateWeekend: '#888',
    tdDateNormal:  '#ffffff',
    tdStatusBorder: '2px solid #444',
    tfootBg:      '#111',
    tfootBorderTop: '2px solid #444',
    tfootTdDate:  { background: '#222', borderRight: '2px solid #444', color: '#ffffff' },
    tfootBorder:  '1px solid #333',
    colBorder:    '1px solid #333',
    legendBorder: '1px solid #333',
    legendMutedColor: '#666',
    dash:         '#555',
    textNormal:   '#ffffff',
    iconColor:    'text-primary',
  },
  light: {
    wrap:         { background: '#ffffff', border: '1px solid #cccccc' },
    headerBar:    { borderBottom: '1px solid #cccccc', background: '#f5f5f5' },
    headerTxt:    '#000000',
    monthTxt:     '#555555',
    thDate:       { background: '#e8e8e8', borderRight: '2px solid #bbbbbb', color: '#000000' },
    thStatus:     { background: '#e8e8e8', borderLeft: '2px solid #bbbbbb', color: '#555555' },
    thSub:        (si, cat) => ({ background: '#eeeeee', borderLeft: si === 0 ? `2px solid ${cat.border}` : '1px solid #cccccc', color: si === 0 ? cat.accent : '#555555' }),
    rowBg:        (isToday, isWeekend, i) => isToday ? '#e8f0fe' : i % 2 === 0 ? '#ffffff' : '#f5f5f5',
    rowHover:     '#eef2ff',
    rowBorder:    '1px solid #dddddd',
    tdDate:       (isToday) => ({ background: isToday ? '#e8f0fe' : '#eeeeee', borderRight: '2px solid #bbbbbb', color: '#000000' }),
    tdDateTodayColor: '#1d4ed8',
    tdDateWeekend: '#888888',
    tdDateNormal:  '#000000',
    tdStatusBorder: '2px solid #bbbbbb',
    tfootBg:      '#e0e0e0',
    tfootBorderTop: '2px solid #aaaaaa',
    tfootTdDate:  { background: '#d0d0d0', borderRight: '2px solid #aaaaaa', color: '#000000' },
    tfootBorder:  '1px solid #cccccc',
    colBorder:    '1px solid #cccccc',
    legendBorder: '1px solid #cccccc',
    legendMutedColor: '#888888',
    dash:         '#aaaaaa',
    textNormal:   '#000000',
    iconColor:    'text-blue-600',
  },
};

// ─── main component ───────────────────────────────────────────────────────────
export default function DailySalesTable({ processedSales, onToggleDonation, onRowClick, monthLabel, goal = {} }) {
  const [theme, setTheme] = React.useState('dark');
  const T = THEMES[theme];

  // Calculate totals
  const totals = processedSales.reduce((acc, sale) => {
    acc.fuel += sale.fuel_sale || 0;
    acc.additives_with_donation += sale.additives_sale || 0;
    acc.additives_without_donation += sale.skipAdditives ? 0 : (sale.additives_sale || 0);
    acc.arla += sale.arla_sale || 0;
    acc.aggregates += sale.aggregates_sale || 0;
    acc.gross_profit += sale.gross_profit || 0;
    return acc;
  }, { fuel: 0, additives_with_donation: 0, additives_without_donation: 0, arla: 0, aggregates: 0, gross_profit: 0 });

  // Total META (monthly goal) per category
  const goalTotals = {
    fuel:        goal.fuel_goal || 0,
    additives:   goal.additives_goal || 0,
    arla:        goal.arla_goal || 0,
    aggregates:  goal.aggregates_goal || 0,
    gross_profit: goal.gross_profit_goal || 0,
  };

  // Meta real de aditivos: desconta a meta diária dos dias pulados (1ª Sexta / Doação)
  const skipDaysCount = processedSales.filter(s => s.skipAdditives).length;
  const daysInMonth = (goal.month && goal.year) ? getDaysInMonth(goal.month, goal.year) : 0;
  const dailyAdditivesGoal = goalTotals.additives > 0 && daysInMonth > 0 ? goalTotals.additives / daysInMonth : 0;
  const adjustedAdditivesGoal = goalTotals.additives - (dailyAdditivesGoal * skipDaysCount);

  const getTotalSold = (catKey) => {
    if (catKey === 'fuel') return totals.fuel;
    if (catKey === 'additives') return null; // special dual row
    if (catKey === 'arla') return totals.arla;
    if (catKey === 'aggregates') return totals.aggregates;
    if (catKey === 'gross_profit') return totals.gross_profit;
    return 0;
  };

  // % atingido para SALDO footer: sold/goal * 100
  const getSaldoPct = (catKey) => {
    const sold = catKey === 'additives' ? totals.additives_without_donation : getTotalSold(catKey);
    const g = goalTotals[catKey];
    if (!g) return null;
    return (sold / g) * 100;
  };

  // % faltou para ACUM footer: (sold - goal) / goal * 100
  const getAcumPct = (catKey) => {
    const sold = catKey === 'additives' ? totals.additives_without_donation : getTotalSold(catKey);
    const g = goalTotals[catKey];
    if (!g) return null;
    return ((sold - g) / g) * 100;
  };

  return (
    <TooltipProvider>
      <div className="rounded-2xl overflow-hidden" style={T.wrap}>

        {/* header bar */}
        <div className="flex items-center justify-between gap-2 px-4 py-2" style={T.headerBar}>
          <div className="flex items-center gap-2">
            <Zap className={`w-4 h-4 ${T.iconColor}`} />
            <span className="text-xs font-bold uppercase tracking-[0.2em]" style={{ color: T.headerTxt }}>
              Painel de Metas do Mês
            </span>
          </div>
          <div className="flex items-center gap-3">
            {monthLabel && (
              <span className="text-xs font-black uppercase tracking-[0.2em] font-mono" style={{ color: T.monthTxt }}>
                {monthLabel}
              </span>
            )}
            {/* Theme toggle */}
            <button
              onClick={() => setTheme(t => t === 'dark' ? 'light' : 'dark')}
              className="flex items-center gap-1 text-[10px] font-bold px-2 py-1 rounded-full border transition-all"
              style={{
                borderColor: theme === 'dark' ? 'rgba(255,255,255,0.15)' : '#cbd5e1',
                color: theme === 'dark' ? 'rgba(255,255,255,0.6)' : '#64748b',
                background: theme === 'dark' ? 'rgba(255,255,255,0.05)' : '#f1f5f9',
              }}
            >
              {theme === 'dark' ? <Sun className="w-3 h-3" /> : <Moon className="w-3 h-3" />}
              {theme === 'dark' ? 'White' : 'Dark'}
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse" style={{ minWidth: 960, borderSpacing: 0 }}>

            {/* ── THEAD ── */}
            <thead>
              <tr>
                <th
                  rowSpan={2}
                  className="sticky left-0 z-20 text-left text-[10px] font-bold uppercase tracking-[0.15em]"
                  style={{ ...T.thDate, minWidth: 42, padding: '3px 4px' }}
                >
                  DATA
                </th>

                {CATEGORIES.map((cat) => (
                  <th
                    key={cat.key}
                    colSpan={4}
                    className="text-center text-[10px] font-black uppercase"
                    style={{
                      background: cat.bg,
                      borderLeft: `2px solid ${cat.border}`,
                      borderBottom: `1px solid ${cat.border}30`,
                      color: cat.accent,
                      letterSpacing: '0.10em',
                      padding: '3px 0',
                    }}
                  >
                    {cat.label}
                  </th>
                ))}

                <th
                  rowSpan={2}
                  className="text-center text-[10px] font-bold uppercase tracking-widest"
                  style={{ ...T.thStatus, minWidth: 56, padding: '0 1px' }}
                >
                  STATUS
                </th>
              </tr>

              <tr>
                {CATEGORIES.map(cat =>
                  SUB_COLS.map((sub, si) => (
                    <th
                      key={`${cat.key}-${sub.id}`}
                      className="text-center text-[9px] font-bold uppercase tracking-widest"
                      style={{
                        ...T.thSub(si, cat),
                        minWidth: cat.key === 'additives' ? 40 : 58,
                        padding: '2px 1px',
                      }}
                    >
                      {sub.label}
                    </th>
                  ))
                )}
              </tr>
            </thead>

            {/* ── TBODY ── */}
            <tbody>
              {processedSales.map((sale, i) => {
                const dateObj = new Date(sale.date + 'T12:00:00');
                const dow = dateObj.getDay();
                const isWeekend = dow === 0 || dow === 6;
                const isToday = sale.date === new Date().toISOString().split('T')[0];
                const rowBg = T.rowBg(isToday, isWeekend, i);

                return (
                  <tr
                    key={sale.date}
                    onClick={() => onRowClick?.(sale)}
                    style={{ cursor: 'pointer', background: rowBg, borderBottom: T.rowBorder, height: '22px' }}
                    onMouseEnter={e => e.currentTarget.style.background = T.rowHover}
                    onMouseLeave={e => e.currentTarget.style.background = rowBg}
                  >
                    {/* DATE */}
                    <td
                      className="sticky left-0 z-10 whitespace-nowrap relative"
                      style={{ ...T.tdDate(isToday), minWidth: 42, padding: '0 4px' }}
                    >
                      {isToday && <div className="absolute left-0 top-0 bottom-0 w-0.5 bg-blue-500" />}
                      <span
                        className="font-mono text-[11px] font-bold"
                        style={{ color: isToday ? T.tdDateTodayColor : isWeekend ? T.tdDateWeekend : T.tdDateNormal }}
                      >
                        {format(dateObj, 'dd/MM')}
                      </span>
                    </td>

                    {/* CATEGORIES */}
                    {CATEGORIES.map((cat) => {
                      const isSkip = cat.key === 'additives' && sale.skipAdditives;
                      const saleVal = sale[cat.saleKey];
                      const metaVal = isSkip ? null : sale.dailyGoals?.[cat.key];
                      const saldoVal = isSkip ? null : sale.dayBalance?.[cat.key];
                      const acumVal = isSkip ? null : sale.accumulated?.[cat.key];

                      const isDonation = isSkip && cat.key === 'additives';
                      const donBg = 'rgba(234,179,8,0.08)';
                      const donBorder = `1px solid rgba(234,179,8,0.25)`;
                      const isAdditives = cat.key === 'additives';

                      const catBorderL = isDonation ? `2px solid #eab308` : `2px solid ${cat.border}`;
                      const innerBorderL = isDonation ? `1px solid rgba(234,179,8,0.4)` : T.colBorder;

                      return (
                        <React.Fragment key={cat.key}>
                          {/* META */}
                          <td className="text-center" style={{ ...P, borderLeft: catBorderL, borderRight: innerBorderL, minWidth: isAdditives ? 40 : 58 }}>
                            {numCell(metaVal, cat.key, false, isDonation ? '#eab308' : T.textNormal, isDonation)}
                          </td>
                          {/* VENDA */}
                          <td className="text-center" style={{ ...P, borderLeft: innerBorderL, borderRight: innerBorderL, minWidth: isAdditives ? 40 : 58 }}>
                            {saleVal > 0
                              ? <span className="font-mono font-bold whitespace-nowrap" style={{ fontSize: SMALL_CATS.includes(cat.key) ? '9px' : '11px', color: isDonation ? '#eab308' : T.textNormal, opacity: isDonation ? 0.8 : 1 }} title={isDonation ? 'Não soma (doação)' : undefined}>
                                  {formatCellValue(saleVal, cat.key)}
                                </span>
                              : <span style={{ color: T.dash }}>—</span>
                            }
                          </td>
                          {/* SALDO */}
                          <td className="text-center" style={{ ...P, borderLeft: innerBorderL, borderRight: innerBorderL, background: saldoBg(saldoVal), minWidth: isAdditives ? 40 : 58 }}>
                            {numCell(saldoVal, cat.key, true)}
                          </td>
                          {/* ACUM */}
                          <td className="text-center" style={{ ...P, borderLeft: innerBorderL, borderRight: innerBorderL, background: acumBg(acumVal), minWidth: isAdditives ? 40 : 58 }}>
                            {numCell(acumVal, cat.key, true)}
                          </td>
                        </React.Fragment>
                      );
                    })}

                    {/* STATUS */}
                    <td className="text-center" style={{ borderLeft: T.tdStatusBorder, padding: '0 1px' }}>
                      {sale.skipAdditives && (
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <button
                              className="inline-flex items-center gap-1 text-[9px] font-bold px-1.5 py-0.5 rounded-full border transition-all hover:scale-105"
                              style={{
                                color: sale.additives_auto_skip ? '#f97316' : '#a855f7',
                                borderColor: sale.additives_auto_skip ? 'rgba(249,115,22,0.4)' : 'rgba(168,85,247,0.4)',
                                background: sale.additives_auto_skip ? 'rgba(249,115,22,0.1)' : 'rgba(168,85,247,0.1)',
                              }}
                              onClick={e => { e.stopPropagation(); !sale.additives_auto_skip && onToggleDonation?.(sale); }}
                            >
                              <Gift className="w-2 h-2" />
                              {sale.additives_auto_skip ? '1ª Sex' : 'Doação'}
                            </button>
                          </TooltipTrigger>
                          <TooltipContent side="left" className="text-xs">
                            {sale.additives_auto_skip ? 'Primeira sexta-feira do mês — pulo automático' : 'Dia de doação — clique para remover'}
                          </TooltipContent>
                        </Tooltip>
                      )}
                      {!sale.skipAdditives && sale.fuel_sale > 0 && (
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <button
                              onClick={e => { e.stopPropagation(); onToggleDonation?.(sale); }}
                              className="inline-flex items-center gap-1 text-[9px] font-bold px-1.5 py-0.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 transition-all"
                            >
                              ✓ OK
                            </button>
                          </TooltipTrigger>
                          <TooltipContent side="left" className="text-xs">Marcar como doação</TooltipContent>
                        </Tooltip>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>

            {/* ── TFOOT — totals ── */}
            <tfoot>
              <tr style={{ background: T.tfootBg, borderTop: T.tfootBorderTop }}>
                <td
                  className="sticky left-0 z-10 text-[10px] font-black uppercase tracking-widest whitespace-nowrap"
                  style={{ ...T.tfootTdDate, padding: '4px 4px' }}
                >
                  TOTAL
                </td>

                {CATEGORIES.map((cat) => {
                  const totalVal = getTotalSold(cat.key);
                  const goalVal = goalTotals[cat.key];
                  const isAdditives = cat.key === 'additives';
                  const saldoPct = getSaldoPct(cat.key);
                  const acumPct = getAcumPct(cat.key);

                  return (
                    <React.Fragment key={cat.key}>
                      {/* META — total meta mensal */}
                      <td className="text-center" style={{ ...P, borderLeft: `2px solid ${cat.border}`, borderRight: T.colBorder }}>
                        {isAdditives && skipDaysCount > 0 ? (
                          <div className="flex flex-col items-center">
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <span className="font-mono font-black cursor-default leading-tight" style={{ fontSize: '11px', color: T.textNormal }}>
                                  {goalVal ? formatCellValue(goalVal, cat.key) : '—'}
                                </span>
                              </TooltipTrigger>
                              <TooltipContent side="top" className="text-xs">Meta mensal original</TooltipContent>
                            </Tooltip>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <span className="font-mono font-bold cursor-default leading-tight pt-0.5" style={{ fontSize: '10px', color: T.legendMutedColor }}>
                                  {formatCellValue(adjustedAdditivesGoal, cat.key)}
                                </span>
                              </TooltipTrigger>
                              <TooltipContent side="bottom" className="text-xs">Meta real (sem {skipDaysCount} {skipDaysCount === 1 ? 'dia' : 'dias'} de 1ª Sexta/Doação)</TooltipContent>
                            </Tooltip>
                          </div>
                        ) : (
                          <span className="font-mono font-black whitespace-nowrap" style={{ fontSize: SMALL_CATS.includes(cat.key) ? '9px' : '11px', color: T.textNormal }}>
                            {goalVal ? formatCellValue(goalVal, cat.key) : '—'}
                          </span>
                        )}
                      </td>
                      {/* VENDA — total vendido */}
                      <td className="text-center" style={{ ...P, borderLeft: T.colBorder, borderRight: T.colBorder }}>
                        {isAdditives ? (
                          <div className="flex flex-col items-center">
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <span className="font-mono text-[11px] font-black cursor-default leading-tight" style={{ color: T.textNormal }}>
                                  {formatCellValue(totals.additives_with_donation, 'additives')}
                                </span>
                              </TooltipTrigger>
                              <TooltipContent side="top" className="text-xs">Com 1ª Sexta / Doação</TooltipContent>
                            </Tooltip>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <span className="font-mono text-[10px] font-bold cursor-default leading-tight pt-0.5" style={{ color: T.legendMutedColor }}>
                                  {formatCellValue(totals.additives_without_donation, 'additives')}
                                </span>
                              </TooltipTrigger>
                              <TooltipContent side="bottom" className="text-xs">Sem 1ª Sexta / Doação</TooltipContent>
                            </Tooltip>
                          </div>
                        ) : (
                          <span className="font-mono font-black whitespace-nowrap" style={{ fontSize: SMALL_CATS.includes(cat.key) ? '9px' : '11px', color: T.textNormal }}>
                            {totalVal !== null ? formatCellValue(totalVal, cat.key) : '—'}
                          </span>
                        )}
                      </td>
                      {/* SALDO — % atingido */}
                      <td className="text-center" style={{ ...P, borderLeft: T.colBorder, borderRight: T.colBorder, background: saldoBg(saldoPct != null ? (saldoPct >= 100 ? 1 : -1) : null) }}>
                        {pctCell(saldoPct, false)}
                      </td>
                      {/* ACUM — % faltou */}
                      <td className="text-center" style={{ ...P, borderLeft: T.colBorder, borderRight: T.colBorder, background: acumBg(acumPct) }}>
                        {pctCell(acumPct, true)}
                      </td>
                    </React.Fragment>
                  );
                })}

                <td style={{ borderLeft: T.tdStatusBorder }} />
              </tr>
            </tfoot>
          </table>
        </div>

        {/* legend */}
        <div className="flex flex-wrap items-center gap-3 px-4 py-2" style={{ borderTop: T.legendBorder }}>
          {CATEGORIES.map(cat => (
            <div key={cat.key} className="flex items-center gap-1.5">
              <div className="w-2 h-2 rounded-full" style={{ background: cat.accent }} />
              <span className="text-[10px] font-semibold uppercase tracking-widest" style={{ color: cat.accent }}>
                {cat.label}
              </span>
            </div>
          ))}
          <div className="ml-auto flex items-center gap-3 text-[10px]" style={{ color: T.legendMutedColor }}>
            <span>Saldo: <span style={{ color: BG_YELLOW }}>■</span> negativo / <span style={{ color: BG_GREEN }}>■</span> positivo</span>
            <span>Acum: <span style={{ color: BG_RED }}>■</span> negativo / <span style={{ color: BG_GREEN }}>■</span> positivo</span>
          </div>
        </div>
      </div>
    </TooltipProvider>
  );
}