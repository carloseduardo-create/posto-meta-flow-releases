import { FileCode2 } from 'lucide-react';

export default function FileList({ files, selected, onSelect }) {
  return (
    <div
      className="rounded-xl overflow-hidden"
      style={{ border: '1px solid hsl(var(--surface-border))', background: 'hsl(var(--surface-1))' }}
    >
      <div className="max-h-[560px] overflow-y-auto">
        {files.map((file) => {
          const isActive = file.path === selected;
          return (
            <button
              key={file.path}
              onClick={() => onSelect(file.path)}
              className={`w-full text-left px-3 py-2 text-[11px] font-mono flex items-center gap-2 transition-colors border-b ${
                isActive
                  ? 'bg-primary/15 text-foreground'
                  : 'text-muted-foreground hover:bg-foreground/5 hover:text-foreground'
              }`}
              style={{ borderColor: 'hsl(var(--surface-border))' }}
            >
              <FileCode2 className={`w-3.5 h-3.5 flex-shrink-0 ${isActive ? 'text-primary' : ''}`} />
              <span className="truncate">{file.path}</span>
            </button>
          );
        })}
        {files.length === 0 && (
          <p className="px-3 py-8 text-xs text-muted-foreground text-center">Nenhum arquivo encontrado.</p>
        )}
      </div>
    </div>
  );
}