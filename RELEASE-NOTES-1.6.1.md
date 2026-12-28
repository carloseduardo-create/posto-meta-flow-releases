# Posto Meta Flow Desktop 1.6.1

## Correção do atualizador do instalador

- Corrigido o fluxo de estado da tela de atualização: a conclusão da chamada de download não redefine mais a interface para 0%.
- Quando o download termina, a tela passa a apresentar a ação **Instalar e reiniciar**.
- A verificação preserva o estado de pacote baixado durante a mesma sessão.
- O processo principal confirma a conclusão do download antes de liberar a instalação.
- Adicionados registros no log para solicitação de download, conclusão, solicitação de instalação e falhas do instalador.

## Preservação de dados

Esta versão não altera o banco local, os usuários offline, vendas, metas, pendências de sincronização nem o caminho de dados em `%APPDATA%\\posto-meta-flow`. O instalador mantém `deleteAppDataOnUninstall: false`.

## Validação

O código foi atualizado no repositório. A compilação e o teste de instalação precisam ser confirmados pelo GitHub Actions e em um computador Windows.