import { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { format } from 'date-fns';
import { Sparkles, RefreshCw, Award, Lightbulb, Target, TrendingUp } from 'lucide-react';

const fmt = (n, d = 0) => (n || 0).toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d });

const WD_NAMES = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];

function buildPrompt(weekdayAverages, last7Days, avg7) {
  const weekdayLines = weekdayAverages
    .filter(w => w.count > 0)
    .map(w => `${w.weekday}: Combustível ${fmt(w.fuel, 0)}L, Aditivos ${fmt(w.additives, 1)}, ARLA ${fmt(w.arla, 0)}L, Agregados R$${fmt(w.aggregates, 0)}, Lucro R$${fmt(w.gross_profit, 0)} (média de ${w.count} dias)`)
    .join('\n');

  const last7Lines = last7Days
    .map(s => {
      const d = new Date(s.date + 'T12:00:00');
      const wd = WD_NAMES[d.getDay()];
      return `${format(d, 'dd/MM')} (${wd}): Combustível ${fmt(s.fuel_sale || 0, 0)}L, Aditivos ${fmt(s.additives_sale || 0, 1)}, ARLA ${fmt(s.arla_sale || 0, 0)}L, Agregados R$${fmt(s.aggregates_sale || 0, 0)}, Lucro R$${fmt(s.gross_profit || 0, 0)}`;
    })
    .join('\n');

  return `Você é um analista de negócios especializado em postos de combustíveis. Analise os dados de vendas do Posto 29 e forneça insights estratégicos de alavancagem.

MÉDIAS POR DIA DA SEMANA (dados históricos):
${weekdayLines}

DETALHAMENTO DOS 7 ÚLTIMOS DIAS:
${last7Lines}

MÉDIA DIÁRIA (7 dias): Combustível ${fmt(avg7.fuel, 0)}L, Aditivos ${fmt(avg7.additives, 1)}, ARLA ${fmt(avg7.arla, 0)}L, Lucro R$${fmt(avg7.gross_profit, 0)}

Com base nesses dados, forneça:
1. melhores_dias: os 2 dias da semana com maior volume de vendas
2. pontos_fortes: análise concisa dos pontos fortes identificados
3. sugestoes_alavancagem: 3-4 sugestões práticas de alavancagem para aumentar vendas nos dias mais fracos e maximizar os dias fortes
4. estrategias: 3-4 estratégias acionáveis para o posto
5. resumo: resumo em 1-2 frases

Responda em português brasileiro, com tom profissional e direto.`;
}

export default function LeverageAnalysis({ weekdayAverages, last7Days, avg7 }) {
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const generate = async () => {
    setLoading(true);
    setError(null);
    try {
      const prompt = buildPrompt(weekdayAverages, last7Days, avg7);
      const res = await base44.integrations.Core.InvokeLLM({
        prompt,
        response_json_schema: {
          type: 'object',
          properties: {
            melhores_dias: { type: 'array', items: { type: 'string' } },
            pontos_fortes: { type: 'string' },
            sugestoes_alavancagem: { type: 'array', items: { type: 'string' } },
            estrategias: { type: 'array', items: { type: 'string' } },
            resumo: { type: 'string' },
          },
          required: ['melhores_dias', 'pontos_fortes', 'sugestoes_alavancagem', 'estrategias', 'resumo'],
        },
      });
      setAnalysis(res);
    } catch (e) {
      setError('Não foi possível gerar a análise.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (last7Days.length > 0 && !analysis && !loading) {
      generate();
    }
  }, [last7Days]);

  return (
    <div className="rounded-2xl overflow-hidden" style={{ background: 'hsl(var(--surface-2))', border: '1px solid hsl(var(--surface-border))' }}>
      <div className="px-5 py-3 border-b border-border/50 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-blue-400" />
          <span className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">Análise Inteligente — Alavancagem & Estratégias</span>
        </div>
        <Button size="sm" variant="ghost" onClick={generate} disabled={loading} className="text-xs text-muted-foreground hover:text-foreground">
          <RefreshCw className={`w-3 h-3 ${loading ? 'animate-spin' : ''}`} />
          {loading ? 'Analisando...' : 'Atualizar'}
        </Button>
      </div>

      <div className="p-5">
        {loading && !analysis ? (
          <div className="space-y-3">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
            <Skeleton className="h-20 w-full" />
          </div>
        ) : error ? (
          <div className="text-center py-6">
            <p className="text-red-400 text-sm mb-3">{error}</p>
            <Button size="sm" onClick={generate}>Tentar novamente</Button>
          </div>
        ) : analysis ? (
          <div className="space-y-5">
            {/* Resumo */}
            <div className="flex items-start gap-3 p-4 rounded-xl" style={{ background: 'hsl(var(--surface-3))' }}>
              <TrendingUp className="w-5 h-5 text-blue-400 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-1">Resumo</p>
                <p className="text-sm text-foreground">{analysis.resumo}</p>
              </div>
            </div>

            {/* Melhores dias */}
            {analysis.melhores_dias?.length > 0 && (
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <Award className="w-4 h-4 text-amber-400" />
                  <span className="text-[10px] font-black uppercase tracking-widest text-amber-400">Melhores Dias</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {analysis.melhores_dias.map((d, i) => (
                    <span key={i} className="px-3 py-1.5 rounded-full text-sm font-bold" style={{ background: i === 0 ? '#00b05020' : '#3b82f620', color: i === 0 ? '#00b050' : '#3b82f6', border: `1px solid ${i === 0 ? '#00b05055' : '#3b82f655'}` }}>
                      {d}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Pontos fortes */}
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Target className="w-4 h-4 text-emerald-400" />
                <span className="text-[10px] font-black uppercase tracking-widest text-emerald-400">Pontos Fortes</span>
              </div>
              <p className="text-sm text-foreground leading-relaxed">{analysis.pontos_fortes}</p>
            </div>

            {/* Sugestões de alavancagem */}
            {analysis.sugestoes_alavancagem?.length > 0 && (
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <Lightbulb className="w-4 h-4 text-yellow-400" />
                  <span className="text-[10px] font-black uppercase tracking-widest text-yellow-400">Sugestões de Alavancagem</span>
                </div>
                <ul className="space-y-2">
                  {analysis.sugestoes_alavancagem.map((s, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-foreground">
                      <span className="text-yellow-400 font-bold mt-0.5">{i + 1}.</span>
                      <span>{s}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Estratégias */}
            {analysis.estrategias?.length > 0 && (
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <Sparkles className="w-4 h-4 text-blue-400" />
                  <span className="text-[10px] font-black uppercase tracking-widest text-blue-400">Estratégias</span>
                </div>
                <ul className="space-y-2">
                  {analysis.estrategias.map((s, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-foreground">
                      <span className="text-blue-400 font-bold mt-0.5">{i + 1}.</span>
                      <span>{s}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
}