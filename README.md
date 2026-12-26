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
