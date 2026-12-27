# Posto Meta Flow — Atualizações oficiais

Este repositório público é usado exclusivamente para distribuir atualizações do aplicativo Windows **Posto Meta Flow**.

- Aplicativo: https://antique-posto-meta-flow.base44.app
- Repositório de atualizações: https://github.com/carloseduardo-create/posto-meta-flow-releases
- Canal: Windows x64 / instalador NSIS
- Atualização automática: Electron `electron-updater`, consultando as GitHub Releases.

## Como funciona

O aplicativo instalado consulta a Release mais recente. Quando houver uma versão mais nova, o usuário clica em **Atualizar**; o instalador é baixado, o aplicativo é fechado, a atualização é instalada e o programa é reaberto. A sincronização de dados Base44 é independente desse processo.

## Publicação

Cada publicação deve incluir os artefatos gerados pelo electron-builder:

- `Posto-Meta-Flow-Setup-X.Y.Z.exe`
- `Posto-Meta-Flow-Setup-X.Y.Z.exe.blockmap` (quando gerado)
- `latest.yml`

Não envie arquivos JSON de exportação de dados para este repositório. O arquivo `latest.yml` é metadado técnico gerado automaticamente pelo electron-builder, não é backup de dados.

## Segurança

Nunca publique tokens Base44, senhas, arquivos `.env`, banco local, dados de clientes ou credenciais. O token de publicação do GitHub deve ficar apenas no ambiente seguro da máquina que publica a versão; nunca deve ser incluído no instalador ou no código do aplicativo.

## Gerar o instalador automaticamente (GitHub Actions)

O instalador Windows e gerado pelo fluxo `.github/workflows/build-installer.yml` sempre que uma tag `v*` e enviada.

**O que o repositorio precisa conter:** o codigo-fonte completo do Desktop, incluindo `package.json` (com a versao correta e a configuracao do electron-builder), `package-lock.json`, `electron/`, `src/`, `vite.config.js` e `index.html`.

**Como publicar uma versao:**

1. Ajuste `"version"` no `package.json` para a versao desejada (ex.: `1.0.6`).
2. Envie o codigo e a tag:
   ```
   git tag v1.0.6
   git push origin main --tags
   ```
3. Acompanhe a execucao na aba **Actions** (maquina `windows-latest`).
4. Ao terminar, uma release em **rascunho** aparece com o instalador `.exe`, o `latest.yml` e o `.blockmap`. Revise e clique em **Publish release**.

O aplicativo instalado so enxerga a atualizacao depois que a release for publicada.
