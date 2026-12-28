import { useMemo, useState } from 'react';
import { useAuth } from '@/lib/AuthContext';
import { sourceFiles, buildBundle, bundleSizeKb } from '@/lib/appSource';
import FileList from '@/components/source/FileList';
import CodeViewer from '@/components/source/CodeViewer';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Link } from 'react-router-dom';
import { Code2, Copy, Check, Download, Lock, ArrowLeft } from 'lucide-react';

export default function SourceCode() {
  const { user, isAdminGeneral } = useAuth();
  const isCreator = isAdminGeneral && user?.id === 'local-admin-general';
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(sourceFiles[0]?.path || '');
  const [copied, setCopied] = useState('');

  const bundle = useMemo(() => buildBundle(sourceFiles), []);
  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return query ? sourceFiles.filter((f) => f.path.toLowerCase().includes(query)) : sourceFiles;
  }, [search]);

  const current = sourceFiles.find((f) => f.path === selected) || filtered[0];

  const copy = async (text, key) => {
    await navigator.clipboard.writeText(text);
    setCopied(key);
    setTimeout(() => setCopied(''), 2000);
  };

  const saveFile = (name, text) => {
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    link.click();
    URL.revokeObjectURL(url);
  };

  const download = () => saveFile('posto-meta-29-codigo-fonte.txt', bundle);

  const downloadFile = (file) => saveFile(file.path.split('/').pop(), file.content);

  if (!isCreator) {
    return (
      <div className="p-6 flex flex-col items-center justify-center min-h-[60vh] text-center gap-3">
        <div
          className="w-12 h-12 rounded-2xl flex items-center justify-center"
          style={{ background: 'hsl(var(--surface-2))', border: '1px solid hsl(var(--surface-border))' }}
        >
          <Lock className="w-5 h-5 text-muted-foreground" />
        </div>
        <h2 className="text-base font-bold text-foreground">Acesso restrito</h2>
        <p className="text-xs text-muted-foreground max-w-xs">
          O código-fonte é visível apenas para o criador do app.
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-4 md:p-6 max-w-7xl mx-auto space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-full bg-orange-500 px-4 py-2 text-xs font-bold uppercase tracking-wide text-white shadow-md transition-colors hover:bg-orange-600 mb-3"
          >
            <ArrowLeft className="w-3 h-3" /> Voltar aos postos
          </Link>
          <h1 className="text-lg font-bold text-foreground flex items-center gap-2">
            <Code2 className="w-4 h-4 text-primary" /> Código-fonte
          </h1>
          <p className="text-[11px] text-muted-foreground mt-0.5">
            {sourceFiles.length} arquivos · {bundleSizeKb(bundle)} KB · acesso do criador
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button size="sm" variant="outline" onClick={() => copy(bundle, 'all')}>
            {copied === 'all' ? (
              <>
                <Check className="w-3.5 h-3.5" /> Copiado
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" /> Copiar tudo
              </>
            )}
          </Button>
          <Button size="sm" onClick={download}>
            <Download className="w-3.5 h-3.5" /> Baixar arquivo único
          </Button>
        </div>
      </div>

      <Input
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Buscar arquivo por caminho (ex: Dashboard, Station, entities)"
        className="h-9 text-xs"
      />

      <div className="grid md:grid-cols-[300px_1fr] gap-4 items-start">
        <FileList files={filtered} selected={current?.path} onSelect={setSelected} />
        <CodeViewer file={current} copied={copied} onCopy={copy} onDownload={downloadFile} />
      </div>
    </div>
  );
}