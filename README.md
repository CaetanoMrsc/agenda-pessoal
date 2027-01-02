# Agenda Pessoal

Agenda web pessoal com tarefas, calendário, finanças e notas, sincronizada pelo Supabase. Abra `index.html` no navegador ou publique a pasta mantendo os caminhos relativos. Não há etapa de compilação.

## Uso

### Telas
- **Painel**: três colunas, do mais urgente ao "algum dia": **Hoje** (a data, aulas, tarefas atrasadas e de hoje, adição rápida, hábitos e o cartão de treino), **Próximos 14 dias** (linha do tempo em formato de agenda: só os dias com algo, agrupados por semana; eventos pessoais e feriados ocupam uma linha, mais leves que as tarefas) e **Sem data** (o cartão do Denver Broncos fica embaixo; tarefas sem prazo). O saldo do mês fica em Finanças.
- **Denver Broncos** (`features/nfl.js`): o Painel mostra a campanha, a posição na divisão, o próximo jogo (data) e o último resultado. Os jogos entram sozinhos no Calendário (com um selo de resultado depois do jogo: V, D, GG para vitória por 17 pontos ou mais e RIP para derrota por 17 ou mais) e no painel do dia, e os dos próximos 14 dias na linha do tempo do Painel, e no dia do jogo ele aparece no topo da coluna Hoje, com placar ao vivo. Eventos pessoais no mesmo dia que citam o adversário ("Dolphins at Mile High") saem do Painel e do Calendário para não repetir. Os dados vêm da API pública, não oficial, da ESPN e ficam guardados no aparelho por 30 minutos (2 minutos durante um jogo); sem conexão, o cartão avisa e o resto da agenda segue normal. Ao abrir o Painel ou o Calendário, uma cópia da tabela de jogos vai para o Supabase (`agenda-nfl-games`), para o widget do iPhone mostrar o jogo do dia.
- **Calendário**: mês com tarefas e feriados (nacionais, do RS, de Porto Alegre e pessoais). Clicar num dia abre o painel do dia, com todas as tarefas dele (o quadro do mês mostra só três) e um campo "Adicionar mais uma". O botão "Hoje" volta ao mês atual. No celular, cada dia mostra só pontinhos coloridos (um por tarefa, feriado ou jogo); tocar num dia mostra a lista completa dele embaixo do mês, com "+ Adicionar neste dia". As aulas não aparecem aqui: ficam na tela Faculdade e no Painel.
- **Faculdade**: grade de aulas da semana e, para cada disciplina, contador de faltas e média das avaliações (veja abaixo).
- **Finanças**: tabela de transações, indicadores do mês, saídas por categoria (clique numa categoria para definir o orçamento) e saldo dos seis meses. "Este mês" volta ao mês atual. O que sobra num mês passa como **saldo anterior** para o mês seguinte; um mês que fecha negativo não passa dívida, e o seguinte começa do zero, e "Importar CSV" lê o extrato do banco.
- **Foco**: cronômetro Pomodoro ligado a uma tarefa, relatório de tempo por categoria, hábitos diários, semanais ou mensais e o rewind de cada mês e do ano (veja abaixo).
- **Notas**: cartões coloridos que podem ser movidos e redimensionados, com formatação e checklists.
- **Tarefas**: lista completa, com filtro por status e duas abas: **Categorias** (filtra por categoria) e **Faculdade** (só as tarefas das disciplinas, com filtro por disciplina). Na aba Faculdade aparecem as disciplinas ligadas a uma categoria de tarefas.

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

### Faculdade
Cadastre cada disciplina com nome, cor, horários das aulas (dia, início, fim e sala), período letivo, limite de faltas e avaliações com peso.

- **Grade**: as aulas aparecem na semana da tela Faculdade e em "Aulas de hoje" no Painel (não no Calendário). Fora do período letivo e em feriados oficiais não há aula.
- **Faltas**: clique numa aula (na tela Faculdade ou no Painel) para registrar ou remover a falta daquele dia; "+ Falta" na lista registra a de hoje. A barra fica âmbar a partir de 75% do limite e vermelha ao atingi-lo.
- **Tarefas**: cada disciplina é também uma categoria de tarefas, com o mesmo nome e a mesma cor. Se já existir uma categoria com esse nome, ou com uma abreviação dele ("Fund. de Redes" para Fundamento de Redes, "Lab Sisop" para Laboratório de Sistemas Operacionais), ela é aproveitada com as tarefas que já tem e passa a usar o nome completo. As tarefas pendentes aparecem junto da disciplina, e "+ Tarefa" cria uma nova já na categoria certa. Renomear ou recolorir a disciplina (ou a categoria) muda as duas; excluir a disciplina mantém a categoria e as tarefas.
- **Notas**: a média é ponderada pelos pesos das avaliações já lançadas, e a tela mostra quanto é preciso tirar no que falta para alcançar a média de aprovação (padrão 6,0).

### Foco e hábitos
- **Pomodoro**: comece pelo ícone de cronômetro na linha da tarefa ou pela tela Foco (15, 25 ou 50 minutos; também existe o foco livre, sem tarefa). Um cartão flutuante mostra o tempo em qualquer tela, com pausar e encerrar. Ao terminar, toca um aviso e começa a pausa. Encerrar antes da hora registra o tempo já focado (a partir de 1 minuto).
- **Relatório**: a tela Foco soma o tempo de hoje, dos últimos 7 e 30 dias, e mostra o tempo por categoria das tarefas.
- **Hábitos**: crie hábitos (Academia, Leitura…) e escolha se cada um é diário, semanal ou mensal (dá para mudar depois, clicando no nome). Marque na grade dos últimos 14 dias, semanas ou meses ou pelos botões "Hábitos" do Painel. Nos semanais e mensais você escolhe também quantas vezes (ex.: 3× por semana); o hábito está feito quando a semana (segunda a domingo) ou o mês chega nessa quantidade de dias. Com mais de uma vez, o quadrado enche aos poucos e clicar nele abre os dias para marcar; o botão do Painel marca o dia de hoje. A sequência conta os períodos seguidos até o atual — se ele ainda não foi marcado, vale até o anterior. Mudar a frequência não apaga os dias já marcados.
- **Rewind**: no último dia de cada mês fica pronta uma retrospectiva em telas cheias: tarefas concluídas, categorias, foco, treinos (com o desenho do percurso mais longo), hábitos, gastos e jogos dos Broncos. Em 31 de dezembro sai também a do ano, com quantas vezes cada hábito foi feito. O aviso aparece no Painel (até o dia 7; o do ano, durante janeiro) e os anteriores ficam na tela Foco. As telas passam sozinhas; toque ou use as setas para andar, segure para pausar e Esc para fechar. Tarefas excluídas não entram na conta.

### Treino
- **Importar**: no Mi Fitness, exporte o treino em **TCX ou GPX** e compartilhe a **imagem** dele. Em "Novo treino", escolha os dois juntos (ou um agora e o outro depois): eles viram um treino só. O arquivo traz percurso, ritmo e tempo de cada km; a imagem traz frequência cardíaca, zonas, cadência, VO₂ e efeito. Também dá para preencher à mão.
- **Conferir**: antes de salvar, os campos aparecem para revisão, e os que a leitura da imagem não garantiu vêm marcados com "conferir".
- **Privacidade**: a leitura é feita no aparelho. Nem a imagem, nem o arquivo, nem as coordenadas são guardados; do percurso fica só o desenho. O leitor de texto (Tesseract.js) é baixado da internet na primeira imagem.
- **Painel**: resumo de 28 dias, curvas de FC, ritmo e cadência no mesmo cursor de tempo, zonas, ritmo por km, evolução e recordes.
- **No Painel**: um cartão mostra os km dos últimos 7 dias, o próximo treino sugerido e o último; some depois de um mês sem treinar.
- **O que vem agora**: sugestão do próximo treino (usa a recuperação pedida pelo relógio e a intensidade do último), previsão de tempo em provas pela fórmula de Riegel (melhor corrida das últimas 6 semanas, até 4 vezes a distância dela), km previstos para o mês e até três dicas, cada uma com o número que a motivou. São regras gerais, não orientação médica.

### Importar extrato (CSV)
Em Finanças, "Importar CSV" abre o arquivo exportado pelo banco. O separador, o cabeçalho e as colunas de data, descrição e valor são descobertos automaticamente (inclusive crédito e débito em colunas separadas). A prévia permite desmarcar linhas, trocar a categoria de cada uma e **inverter os sinais** (faturas de cartão trazem os gastos como valores positivos). Lançamentos que já existem na agenda vêm desmarcados, e a categoria é sugerida a partir de transações anteriores com a mesma descrição. O arquivo é lido só no navegador.

### App no celular (PWA)
Com a agenda publicada em **https**, ela pode ser instalada como app. No iPhone: abra no Safari, toque em **Compartilhar → Adicionar à Tela de Início**. No Android: menu do Chrome → **Instalar app**. Ela abre em tela cheia, com o ícone "CM", e a barra de status acompanha o tema claro/escuro. O conteúdo começa abaixo do relógio e da bateria. No iPhone, o app instalado guarda os dados separado do Safari: é preciso entrar com e-mail e senha uma vez dentro dele. O service worker (`sw.js`) busca os arquivos do site sempre na rede primeiro (um deploy novo aparece na hora) e só usa a cópia guardada sem internet; os dados do Supabase nunca passam por ele.

### Outras ações
- **Arquivar categorias**: no gerenciador de categorias (de tarefas ou de finanças), o ícone de caixa ao lado da lixeira arquiva a categoria. Ela sai da lista principal, dos seletores e dos filtros, mas as tarefas e transações que já a usam continuam com ela. As arquivadas ficam no link discreto "Arquivadas" no fim do gerenciador, de onde dá para desarquivar ou excluir. Categorias de disciplinas não podem ser arquivadas.
- **Arrastar**: no Calendário (no computador), segure uma tarefa e arraste até outro dia; no Painel, arraste entre "Sem data", "Hoje" e os dias de "Próximos 14 dias". No celular, segure o dedo por um instante antes de arrastar. **Esc** cancela e o aviso no rodapé oferece **Desfazer**.
- **Adiar**: o ícone de relógio na linha da tarefa oferece Hoje, Amanhã, Próxima segunda ou Sem data.
- **Excluir**: tarefas, transações e notas somem na hora, e um aviso no rodapé oferece **Desfazer** por alguns segundos. Tarefas repetidas e compras parceladas perguntam antes (só esta, todas ou cancelar).
- **Modais**: **Ctrl+Enter** salva de qualquer campo; **Esc** fecha uma camada por vez (primeiro o gerenciador de categorias, depois o modal).
- **Concluir**: clique na caixa ou aperte Enter com a linha selecionada. Nas listas de pendentes, a tarefa some depois de um instante, o que dá tempo de desmarcar.
- **Adição rápida**: os campos "Adicionar…" no fim das colunas do Painel criam a tarefa com Enter e mantêm o cursor no campo para a próxima.
- **Visual**: tema "Mile High", em azul-marinho e laranja do Denver Broncos, com Barlow no texto e Barlow Condensed nos rótulos, em versão clara e escura. A data completa aparece uma vez só, na coluna Hoje do Painel; o topo de cada tela mostra o título e a semana, e o monograma do menu leva ao Painel (vira uma casa ao passar o mouse). As outras telas ficam em ordem alfabética.
- **Barra do celular**: Painel, Calendário, Tarefas, Foco e Mais. O "Mais" abre Treino, Faculdade, Notas, Finanças e as opções. No computador, o menu lateral mostra todas as telas.
- **Opções** (rodapé do menu; no celular, dentro do "Mais"): tema claro ou escuro, cor de destaque, status da sincronização e sair. Um ponto vermelho no botão avisa quando a nuvem não responde. O tema escolhido fica lembrado no aparelho e já vale na tela de login.

## Organização do projeto

- `index.html`: ponto de entrada e ordem de carregamento dos scripts.
- `manifest.webmanifest`, `sw.js` e `assets/icons/`: o que torna a agenda instalável como app (nome, ícones e funcionamento sem internet).
- `assets/css/app.css`: os estilos do app, incluindo a versão para celular e as animações; `training.css` tem os do painel de treino.
- `assets/js/app.js`: inicialização e atualização da data ao voltar para a aba.
- `assets/js/core/`: constantes (cores, presets de destaque, ícones, monograma `BRAND_INITIALS`) e funções auxiliares de data, formatação e sanitização.
- `assets/js/services/`: cache local e sincronização com o Supabase.
- `assets/js/state/`: estado da aplicação, carregamento dos dados e atualizações em tempo real.
- `assets/js/views/`: conteúdo das telas (painel, calendário, faculdade, tarefas, finanças, notas, foco e treino).
- `assets/js/components/`: estrutura da interface (`shell.js`), linha de tarefa, modais, atalhos de teclado, avisos curtos com "Desfazer" (`toast.js`) e diálogos de confirmação (`dialog.js`, no lugar de `confirm`/`prompt`).
- `assets/js/components/buttons/`: ações dos botões e eventos da interface.
- `assets/js/features/`:
  - `auth.js`: login.
  - `task-actions.js`: criar, editar e excluir tarefas.
  - `quick-capture.js`: interpretação da captura rápida (título, data e categoria).
  - `command-bar.js`: barra do Ctrl+K e busca.
  - `postpone.js`: menu de adiar.
  - `calendar-drag.js`: arrastar tarefas entre dias no calendário e entre colunas do Painel.
  - `focus.js`: cronômetro Pomodoro, sessões de foco e hábitos.
  - `rewind.js`: retrospectiva do mês e do ano.
  - `training.js`: dados dos treinos, união das fontes e janela de importação; `training-coach.js` calcula o próximo treino, as previsões e as dicas; `training-track.js` lê TCX e GPX e `training-image.js` lê a imagem do Mi Fitness.
  - `csv-import.js`: leitura do extrato em CSV e prévia da importação.
  - `courses.js`: disciplinas da faculdade (grade de aulas, faltas, notas e o modal de edição).
  - `animations.js`: animações de concluir, criar e remover tarefas e transições de navegação.
  - `notes/editor.js`: edição das notas.
- `docs/database.md`: estrutura do banco de dados e formato de cada coleção.

Os scripts são carregados em sequência pelo `index.html`. Dependências externas, todas por CDN: **Supabase JS** (autenticação e sincronização), as fontes **Barlow** e **Barlow Condensed** (Google Fonts) e o **Tesseract.js** (leitura de texto, baixado só ao importar a imagem de um treino). Se as fontes não carregarem, o app usa as do sistema; sem o Supabase, não é possível entrar.

## Supabase

Os dados ficam na tabela `kv_store`, um registro JSON por coleção, isolados por `user_id` e protegidos por RLS. Os detalhes estão em `docs/database.md`.

O código suporta várias contas, cada uma com sua agenda privada. Como a agenda é de uso pessoal, o recomendado é **desligar novos cadastros** nas configurações de Authentication do projeto no Supabase (opção que permite novos usuários se cadastrarem), para que ninguém crie contas nele. A chave anônima no código é pública por definição; quem protege os dados são as policies RLS.
