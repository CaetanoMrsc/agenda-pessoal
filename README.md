# Agenda Pessoal

Agenda web pessoal com tarefas, calendário, finanças e notas, sincronizada pelo Supabase. Abra `index.html` no navegador ou publique a pasta mantendo os caminhos relativos. Não há etapa de compilação.

## Uso

### Telas
- **Painel**: três colunas lado a lado (Sem data, Próximos 14 dias, Hoje), cada uma com seu número no topo. A coluna Hoje mostra primeiro as tarefas atrasadas e, embaixo, o saldo dos últimos seis meses.
- **Calendário**: mês com tarefas e feriados (nacionais, do RS, de Porto Alegre e pessoais). O botão "Hoje" volta ao mês atual.
- **Finanças**: tabela de transações, indicadores do mês, saídas por categoria (clique numa categoria para definir o orçamento) e saldo dos seis meses. "Este mês" volta ao mês atual.
- **Notas**: cartões coloridos que podem ser movidos e redimensionados, com formatação e checklists.
- **Tarefas**: lista completa, com filtro por status e por categoria.

### Captura rápida (Ctrl+K)
Abre com **Ctrl+K** em qualquer tela, ou pelo botão "Buscar ou criar" no topo. Escreva a tarefa numa linha: uma prévia mostra título, data e categoria antes de você confirmar.

| Você escreve | Resultado |
|---|---|
| `Prova de Física sex #Estudos` | próxima sexta, categoria Estudos |
| `Entrevista amanhã 9h #Trabalho` | amanhã; o horário fica no título |
| `Entregar diário 15/11 #tcc` | 15 de novembro |
| `Pagar aluguel dia 5` | próximo dia 5 |
| `Ler artigo sobre redes` | sem data |

- **Datas**: só são lidas no **fim** da frase, para não confundir palavras do título. São reconhecidas `hoje`, `amanhã`, `depois de amanhã`, dias da semana (`seg`…`dom`, sempre o próximo), `próxima segunda`, `semana que vem`, `em 3 dias`, `dia 15`, `15/11` e `15/11/26`. Conectores como "até", "na" e "para" antes da data são ignorados. Uma data sem ano que já passou vai para o ano seguinte.
- **Categoria**: `#nome` em qualquer posição. Acentos, maiúsculas e espaços não importam, e o começo do nome basta (`#lab` encontra "Lab Sisop"). Se a tag não existir, a prévia avisa e a tarefa vai para a categoria padrão.
- **Atalhos**: **Enter** cria; **↑/↓** navega; **Ctrl+Enter** abre o formulário completo já preenchido; **Esc** fecha.
- **Busca**: a mesma barra busca tarefas, notas e transações. Escolher um resultado abre o item.

### Outras ações
- **Arrastar no calendário**: segure uma tarefa e arraste até outro dia para mudar a data (no celular, segure o dedo por um instante antes de arrastar). **Esc** cancela e o aviso no rodapé oferece **Desfazer**.
- **Adiar**: o ícone de relógio na linha da tarefa oferece Hoje, Amanhã, Próxima segunda ou Sem data.
- **Excluir**: tarefas, transações e notas somem na hora, e um aviso no rodapé oferece **Desfazer** por alguns segundos. Tarefas repetidas e compras parceladas perguntam antes (só esta, todas ou cancelar).
- **Modais**: **Ctrl+Enter** salva de qualquer campo; **Esc** fecha uma camada por vez (primeiro o gerenciador de categorias, depois o modal).
- **Concluir**: clique na caixa ou aperte Enter com a linha selecionada. Nas listas de pendentes, a tarefa some depois de um instante, o que dá tempo de desmarcar.
- **Adição rápida**: os campos "Adicionar…" no fim das colunas do Painel criam a tarefa com Enter e mantêm o cursor no campo para a próxima.
- **Opções** (rodapé do menu): tema claro ou escuro, cor de destaque, status da sincronização e sair. Um ponto vermelho no botão avisa quando a nuvem não responde. O tema escolhido fica lembrado no aparelho e já vale na tela de login.

## Organização do projeto

- `index.html`: ponto de entrada e ordem de carregamento dos scripts.
- `assets/css/app.css`: todos os estilos, incluindo a versão para celular e as animações.
- `assets/js/app.js`: inicialização e atualização da data ao voltar para a aba.
- `assets/js/core/`: constantes (cores, presets de destaque, ícones, monograma `BRAND_INITIALS`) e funções auxiliares de data, formatação e sanitização.
- `assets/js/services/`: cache local e sincronização com o Supabase.
- `assets/js/state/`: estado da aplicação, carregamento dos dados e atualizações em tempo real.
- `assets/js/views/`: conteúdo das telas (painel, calendário, tarefas, finanças e notas).
- `assets/js/components/`: estrutura da interface (`shell.js`), linha de tarefa, modais, atalhos de teclado, avisos curtos com "Desfazer" (`toast.js`) e diálogos de confirmação (`dialog.js`, no lugar de `confirm`/`prompt`).
- `assets/js/components/buttons/`: ações dos botões e eventos da interface.
- `assets/js/features/`:
  - `auth.js`: login.
  - `task-actions.js`: criar, editar e excluir tarefas.
  - `quick-capture.js`: interpretação da captura rápida (título, data e categoria).
  - `command-bar.js`: barra do Ctrl+K e busca.
  - `postpone.js`: menu de adiar.
  - `animations.js`: animações de concluir, criar e remover tarefas e transições de navegação.
  - `notes/editor.js`: edição das notas.
- `docs/database.md`: estrutura do banco de dados e formato de cada coleção.
- `backup/index-before-reorganization.html`: cópia do HTML anterior à reorganização em pastas.

Os scripts são carregados em sequência pelo `index.html`. Dependências externas, ambas por CDN: **Supabase JS** (autenticação e sincronização) e as fontes **IBM Plex Sans/Mono** (Google Fonts). Se as fontes não carregarem, o app usa as do sistema; sem o Supabase, não é possível entrar.

## Supabase

Os dados ficam na tabela `kv_store`, um registro JSON por coleção, isolados por `user_id` e protegidos por RLS. Os detalhes estão em `docs/database.md`.

O código suporta várias contas, cada uma com sua agenda privada. Como a agenda é de uso pessoal, o recomendado é **desligar novos cadastros** nas configurações de Authentication do projeto no Supabase (opção que permite novos usuários se cadastrarem), para que ninguém crie contas nele. A chave anônima no código é pública por definição; quem protege os dados são as policies RLS.
