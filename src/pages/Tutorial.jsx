import { GraduationCap, BookOpen, Lightbulb } from 'lucide-react';
import TutorialTour from '@/components/tutorial/TutorialTour';
import ModuleGuide from '@/components/tutorial/ModuleGuide';
import RulesCard from '@/components/tutorial/RulesCard';

function SectionTitle({ icon: Icon, label }) {
  return (
    <div className="flex items-center gap-2 mb-3">
      <Icon className="w-4 h-4 text-muted-foreground" />
      <h2 className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">{label}</h2>
    </div>
  );
}

export default function Tutorial() {
  return (
    <div className="p-4 md:p-8 max-w-[1400px] mx-auto space-y-6 bg-background text-foreground">
      {/* Header */}
      <div className="flex items-start gap-3">
        <span
          className="w-11 h-11 rounded-2xl flex items-center justify-center flex-shrink-0"
          style={{ background: 'hsl(var(--surface-2))', border: '1px solid hsl(var(--surface-border))' }}
        >
          <GraduationCap className="w-5 h-5 text-primary" />
        </span>
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Tutorial</h1>
          <p className="text-sm text-muted-foreground mt-1">
            O caminho completo do app, do lançamento do dia até as projeções e comissões.
          </p>
        </div>
      </div>

      {/* Guided tour */}
      <TutorialTour />

      {/* Guide + rules */}
      <div className="grid lg:grid-cols-[1fr_320px] gap-6 items-start">
        <div>
          <SectionTitle icon={BookOpen} label="Passo a passo por tela" />
          <ModuleGuide />
        </div>
        <div>
          <SectionTitle icon={Lightbulb} label="Regras do app" />
          <RulesCard />
        </div>
      </div>
    </div>
  );
}