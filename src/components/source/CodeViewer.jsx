import { Button } from '@/components/ui/button';
import { Copy, Check, Download } from 'lucide-react';

export default function CodeViewer({ file, copied, onCopy, onDownload }) {
  if (!file) return null;
  const lines = file.content.split('\n').length;

  return (
    <div
      className="rounded-xl overflow-hidden flex flex-col min-w-0"
      style={{ border: '1px solid hsl(var(--surface-border))', background: 'hsl(var(--surface-1))' }}
    >
      <div
        className="flex items-center justify-between gap-3 px-3 py-2"
        style={{ borderBottom: '1px solid hsl(var(--surface-border))' }}
      >
        <div className="min-w-0">
          <p className="text-xs font-mono font-semibold text-foreground truncate">{file.path}</p>
          <p className="text-[10px] text-muted-foreground">{lines} linhas</p>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          <Button size="sm" variant="outline" onClick={() => onCopy(file.content, file.path)}>
            {copied === file.path ? (
              <>
                <Check className="w-3.5 h-3.5" /> Copiado
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" /> Copiar
              </>
            )}
          </Button>
          <Button size="sm" variant="outline" onClick={() => onDownload(file)}>
            <Download className="w-3.5 h-3.5" /> Baixar
          </Button>
        </div>
      </div>
      <pre className="p-3 text-[11px] leading-relaxed font-mono text-foreground overflow-auto max-h-[560px] whitespace-pre">
        {file.content}
      </pre>
    </div>
  );
}