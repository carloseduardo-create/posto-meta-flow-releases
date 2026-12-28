// Reúne o código-fonte do app em tempo de build (texto puro de cada arquivo).
const srcFiles = import.meta.glob('/src/**/*.{js,jsx,css}', {
  query: '?raw',
  import: 'default',
  eager: true
});

const rootFiles = import.meta.glob(
  [
    '/tailwind.config.js',
    '/package.json',
    '/vite.config.js',
    '/postcss.config.js',
    '/jsconfig.json',
    '/components.json'
  ],
  { query: '?raw', import: 'default', eager: true }
);

export const sourceFiles = Object.entries({ ...rootFiles, ...srcFiles })
  .map(([path, content]) => ({
    path: path.replace(/^\//, ''),
    content: typeof content === 'string' ? content : String(content)
  }))
  .sort((a, b) => a.path.localeCompare(b.path));

export const buildBundle = (files) => {
  const bar = '='.repeat(72);
  return files
    .map((file) => `// ${bar}\n// ARQUIVO: ${file.path}\n// ${bar}\n\n${file.content}`)
    .join('\n\n\n');
};

export const bundleSizeKb = (text) => Math.max(1, Math.round(new Blob([text]).size / 1024));