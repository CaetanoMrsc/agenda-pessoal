# Agenda Pessoal --- Documentação do Banco de Dados

> **Documento de referência do projeto.**\
> Objetivo: registrar como o banco de dados e a persistência da
> aplicação Agenda Pessoal estão estruturados, para que futuras
> alterações no código possam ser feitas sem precisar reconstruir o
> contexto do projeto.

**Última atualização:** 2026-11-08\
**Fonte:** estrutura documentada anteriormente, código atual em `assets/js/` e confirmação do usuário de que a migração foi executada no SQL Editor do Supabase em 2026-10-15. O banco remoto não foi consultado diretamente nas atualizações deste documento.

------------------------------------------------------------------------

## 1. Visão geral

### Escopo do projeto: multi-user com agendas privadas

Cada conta autenticada possui sua própria agenda privada. Os registros são isolados por `user_id`, protegidos por RLS, e identificados pelo par `(user_id, key)`. Não há compartilhamento entre contas.

Segundo confirmação do usuário, a migração da chave primária já foi executada no projeto Supabase usado pela agenda. As definições abaixo descrevem o esquema após a migração; não foram verificadas por consulta direta ao banco.

O código foi dividido por responsabilidade em `assets/js/core`, `services`, `state`, `views`, `components` (incluindo `components/buttons`) e `features`. Os scripts continuam sendo carregados em ordem pelo `index.html`; essa reorganização não alterou o esquema SQL nem o formato geral de armazenamento.

Na prática, a agenda é usada por uma única pessoa; o suporte a várias contas permanece no código e no esquema. O redesenho visual e as funcionalidades de novembro de 2026 (captura rápida com Ctrl+K, adiar em um clique, animações) **não criaram chaves nem campos novos**: todas operam sobre os formatos descritos abaixo.

A Agenda Pessoal utiliza o **Supabase** como camada de persistência em
nuvem.

O banco possui uma tabela principal:

``` text
public.kv_store
```

Em vez de possuir uma tabela SQL separada para tarefas, notas,
transações etc., a aplicação utiliza um modelo **chave/valor**:

``` text
kv_store
├── key          → identifica o conjunto de dados
├── value        → JSON/JSONB contendo os dados
├── user_id      → usuário proprietário
└── updated_at   → data/hora da última atualização
```

Assim, os dados da aplicação ficam agrupados em diferentes registros da
mesma tabela.

------------------------------------------------------------------------

# 2. Estrutura SQL

## 2.1 Tabela `public.kv_store`

  -------------------------------------------------------------------------------------------
  Coluna         Tipo PostgreSQL                    Obrigatório Default       Função
  -------------- ---------------------------- ----------------- ------------- ---------------
  `key`          `text`                                     Sim ---           Identificador
                                                                              único do
                                                                              conjunto de
                                                                              dados

  `value`        `jsonb`                                    Não `NULL`        Dados da
                                                                              aplicação em
                                                                              formato JSON

  `updated_at`   `timestamp with time zone`                 Não `now()`       Momento da
                                                                              última
                                                                              atualização

  `user_id`      `uuid`                                     Sim ---           Usuário dono do
                                                                              registro
  -------------------------------------------------------------------------------------------

### Chave primária

A chave primária após a migração é:

``` text
kv_store_pkey
    PRIMARY KEY (user_id, key)
```

O índice correspondente é:

``` text
kv_store_pkey
CREATE UNIQUE INDEX kv_store_pkey
ON public.kv_store USING btree (user_id, key)
```

### Chave composta por conta

`key` é única dentro de cada usuário, não globalmente. Assim, contas distintas podem ter uma linha `agenda-tasks`, cada uma associada ao seu próprio `user_id`. A chave primária composta `(user_id, key)` já foi aplicada no projeto Supabase principal. Em outro ambiente, a tabela `kv_store` também precisa dessa chave composta antes de publicar o cliente atualizado.

------------------------------------------------------------------------

# 3. Relacionamento com autenticação

A coluna:

``` text
user_id uuid
```

possui uma foreign key:

``` text
kv_store_user_id_fkey
```

relacionando:

``` text
public.kv_store.user_id
        ↓
auth.users.id
```

Representação:

``` text
auth.users
└── id (uuid)
     │
     └──────────→ public.kv_store.user_id (uuid)
```

A aplicação utiliza o usuário autenticado pelo Supabase Auth para
determinar o proprietário dos dados.

O código obtém o usuário atual através da sessão do Supabase e utiliza:

``` javascript
currentUser.id
```

nas operações de leitura e gravação.

------------------------------------------------------------------------

# 4. RLS --- Row Level Security

A tabela `public.kv_store` está com **RLS habilitado**:

``` text
rowsecurity = true
```

Existem quatro policies para usuários autenticados.

## 4.1 Leitura

**Policy:** `Users can read own data`

``` text
Role: authenticated
Command: SELECT
USING: (auth.uid() = user_id)
```

Um usuário autenticado pode consultar somente registros cujo `user_id`
seja o próprio ID autenticado.

------------------------------------------------------------------------

## 4.2 Inserção

**Policy:** `Users can insert own data`

``` text
Role: authenticated
Command: INSERT
WITH CHECK: (auth.uid() = user_id)
```

O registro inserido precisa possuir `user_id` igual ao usuário
autenticado.

------------------------------------------------------------------------

## 4.3 Atualização

**Policy:** `Users can update own data`

``` text
Role: authenticated
Command: UPDATE
USING: (auth.uid() = user_id)
WITH CHECK: (auth.uid() = user_id)
```

O usuário só pode atualizar registros próprios e não pode alterar o
`user_id` para outro usuário.

------------------------------------------------------------------------

## 4.4 Exclusão

**Policy:** `Users can delete own data`

``` text
Role: authenticated
Command: DELETE
USING: (auth.uid() = user_id)
```

O usuário só pode excluir seus próprios registros.

------------------------------------------------------------------------

# 5. Constraints

Foram observadas as seguintes constraints:

``` text
kv_store_pkey
    PRIMARY KEY
    colunas: user_id, key

kv_store_user_id_fkey
    FOREIGN KEY
    coluna: user_id
    referência: auth.users.id

2200_17489_1_not_null
    CHECK

2200_17489_4_not_null
    CHECK
```

As duas últimas constraints `CHECK` aparecem no banco, mas a consulta
utilizada para coletar as constraints não retornou suas expressões.
Portanto, não registrar uma expressão específica para elas sem consultar
o banco novamente.

Os metadados das colunas confirmam que `key` e `user_id` são `NOT NULL`.

------------------------------------------------------------------------

# 6. Registros utilizados pela aplicação

O código atualmente utiliza estas chaves:

  ---------------------------------------------------------------------------
  `key`                       Conteúdo armazenado     Tipo lógico
  --------------------------- ----------------------- -----------------------
  `agenda-theme`              Tema da aplicação       string

  `agenda-tasks`              Tarefas                 array de objetos

  `agenda-categories`         Categorias de tarefas   array de objetos

  `agenda-fin-transactions`   Transações financeiras  array de objetos

  `agenda-fin-categories`     Categorias financeiras  array de objetos

  `agenda-notes`              Notas                   array de objetos

  `agenda-accent-color`       Cor de destaque         string
  `agenda-holidays`           Feriados pessoais      array de objetos
  `agenda-dashboard-holiday-dismissals` Dispensas no painel    array de strings
  `agenda-courses`            Disciplinas (faculdade) array de objetos
  `agenda-focus-sessions`     Sessões de foco         array de objetos
  `agenda-habits`             Hábitos                 array de objetos
  `agenda-workouts`           Treinos                 array de objetos
  `agenda-nfl-games`          Jogos (só para o widget) array de objetos
  ---------------------------------------------------------------------------

O código carrega esses conjuntos na inicialização, menos
`agenda-nfl-games`, que só é gravado.

------------------------------------------------------------------------

# 7. Estrutura lógica dos dados

## 7.1 `agenda-theme`

Armazena uma string:

``` json
"light"
```

ou:

``` json
"dark"
```

Valor inicial/fallback:

``` text
light
```

------------------------------------------------------------------------

## 7.2 `agenda-accent-color`

Armazena uma string identificando o preset de cor:

``` json
"amber"
```

O valor inicial/fallback é:

``` text
amber
```

Presets definidos em `ACCENT_PRESETS` (`assets/js/core/constants-and-helpers.js`), cada um com uma cor para o tema claro e outra para o escuro:

``` text
amber      (padrão desde 2026-11-07; antes era blue)
graphite
blue
indigo
purple
pink
red
orange
green
teal
```

Um valor salvo que não exista mais na lista volta para `amber`. Contas que já tinham uma cor salva (por exemplo `"blue"`) continuam com ela. A cor do texto sobre o destaque (`--on-accent`) não é armazenada: é calculada pelo contraste.

------------------------------------------------------------------------

## 7.3 Feriados pessoais --- `agenda-holidays`

Feriados criados pela pessoa usuária são salvos como uma lista de objetos:

``` json
{ "id": "uuid", "name": "Aniversário", "date": "2026-10-06", "yearly": true }
```

`date` usa o formato ISO `AAAA-MM-DD`; `yearly` indica se o feriado se repete a cada ano. Os feriados nacionais, estaduais e municipais calculados pelo calendário são gerados pelo código e não são gravados nesta chave.

---

## 7.4 Dispensas de feriados no painel --- `agenda-dashboard-holiday-dismissals`

Esta chave guarda uma lista de identificadores de ocorrencias de feriados dispensadas na coluna "Próximos 14 dias" do painel inicial (até 2026-11-07, as seções "Essa semana" e "A seguir"; o formato dos identificadores não mudou). Cada identificador inclui a origem e a data da ocorrencia, para que dispensar um feriado em um ano nao o esconda nos anos seguintes.

Formato do identificador:

``` text
calendar:<âmbito>:<nome>@AAAA-MM-DD    feriado calculado (ex.: calendar:Nacional:Natal@2026-12-25)
personal:<id>@AAAA-MM-DD               feriado pessoal de agenda-holidays
```

A dispensa afeta somente o painel: nao marca o feriado como concluido, nao o remove de `agenda-holidays` e nao altera sua exibicao no calendario. Essa colecao e sincronizada como uma preferencia separada.

O painel mostra as dispensas do período pelo botão "Dispensados (n)" e permite restaurar cada ocorrencia. Restaurar remove seu identificador desta lista, fazendo o feriado voltar a aparecer no painel. Feriados aparecem junto com as tarefas na linha do tempo, em ordem cronologica.

---

## 7.5 Disciplinas da faculdade --- `agenda-courses`

Array de disciplinas, com a grade de aulas, as faltas e as notas de cada uma.

``` json
[
  {
    "id": "uuid",
    "name": "Fundamentos de Redes",
    "color": "#3478F6",
    "categoryId": "id de agenda-categories ou null",
    "slots": [
      { "day": 2, "start": "08:30", "end": "10:10", "room": "Sala 104" }
    ],
    "start": "2026-08-10",
    "end": "2026-12-19",
    "maxAbsences": 8,
    "absences": ["2026-09-01", "2026-10-13"],
    "target": 6,
    "grades": [
      { "id": "uuid", "name": "Prova 1", "weight": 1, "score": 7.5 },
      { "id": "uuid", "name": "Prova 2", "weight": 1, "score": null }
    ]
  }
]
```

-   `categoryId`: categoria de tarefas da disciplina. Toda disciplina tem a
    sua: ao carregar ou salvar, a aplicação cria a categoria (ou aproveita
    uma com o mesmo nome ou com uma abreviação dele, como "Fund. de Redes") e mantém nome e cor iguais aos da disciplina. A
    categoria de uma disciplina não pode ser excluída pelo gerenciador de
    categorias; excluir a disciplina mantém a categoria e as tarefas.
-   `slots[].day`: dia da semana, de 0 (domingo) a 6 (sábado); `start` e
    `end` no formato `HH:MM` (`end` e `room` podem ser vazios).
-   `start` / `end`: período letivo opcional (`AAAA-MM-DD` ou `null`). Fora
    dele a disciplina não gera aulas.
-   `maxAbsences`: limite de faltas, ou `null` quando não definido.
-   `absences`: datas (`AAAA-MM-DD`) com falta, uma por dia, em ordem.
-   `target`: média para aprovação (padrão 6).
-   `grades[].score`: nota de 0 a 10, ou `null` enquanto não lançada; a
    média é ponderada por `weight`.

As aulas não são gravadas: são calculadas a partir de `slots` para cada
data, e não aparecem em feriados oficiais. A leitura passa por
`validCourses()` (`features/courses.js`), que descarta registros e campos
malformados.

---

## 7.6 Sessões de foco --- `agenda-focus-sessions`

Uma entrada por Pomodoro concluído (ou encerrado antes da hora, a partir
de 1 minuto).

``` json
[
  {
    "id": "uuid",
    "taskId": "uuid da tarefa ou null (foco livre)",
    "title": "Título da tarefa no momento do foco",
    "category": "id da categoria da tarefa ou null",
    "date": "2026-11-15",
    "start": 1794700000000,
    "minutes": 25
  }
]
```

`title` e `category` são cópias: o relatório continua funcionando se a
tarefa for renomeada ou excluída. O cronômetro em andamento não é
sincronizado; fica no `localStorage` do aparelho
(`agenda-device-focus-timer`).

## 7.7 Hábitos --- `agenda-habits`

``` json
[
  { "id": "uuid", "name": "Academia", "color": "#46A758", "freq": "weekly", "goal": 3, "days": ["2026-11-13", "2026-11-14"] }
]
```

`days` lista as datas (`AAAA-MM-DD`) em que o hábito foi feito. `freq` é
`"daily"`, `"weekly"` ou `"monthly"`; ausente ou desconhecido vale
`"daily"`. `goal` é quantos dias a semana (1 a 7) ou o mês (1 a 31)
precisa ter; ausente vale 1, e no diário é sempre 1. Um hábito semanal ou
mensal está feito quando a semana (segunda a domingo) ou o mês tem pelo
menos `goal` datas. A sequência é calculada na tela,
não é gravada. O rewind do mês e do ano também não grava nada: é
calculado a partir dos dados existentes (`assets/js/features/rewind.js`).

## 7.8 Treinos --- `agenda-workouts`

``` json
[
  {
    "id": "uuid", "source": "arquivo+imagem", "type": "Corrida ao ar livre",
    "date": "2027-02-10", "time": "07:30",
    "distance": 5.0, "duration": 1800, "pace": 360, "paceMax": 300,
    "hr": 150, "hrMax": 175, "zones": [60, 300, 900, 480, 60],
    "splits": [365, 360, 358, 362, 355],
    "series": { "hr": [], "pace": [], "cadence": [] },
    "route": { "w": 1000, "h": 718, "points": [] }
  }
]
```

Distância em km, tempos em segundos, ritmo em segundos por km. `series`
guarda 80 pontos por curva e `route`, 320 pontos da forma do percurso,
encaixada numa caixa de 1000 de lado: as coordenadas do lugar não são
gravadas, nem a imagem ou o arquivo importado. Um campo que a origem não
traz fica `null`. A lista completa está em
`assets/js/features/training.js`.

Cada treino ocupa cerca de 4 KB. O aviso do Realtime tem limite de
1.024 KB por mudança; acima disso ele chega sem o `value` (com os
treinos, perto de 260 registros). Nesse caso o app busca a linha completa
na tabela (`refetchRemote`, em `assets/js/state/app-state.js`) em vez de
tratar a coleção como vazia. Vale para todas as chaves.

## 7.9 Jogos para o widget --- `agenda-nfl-games`

``` json
[
  { "id": "401772000", "title": "Broncos vs Chargers", "date": "2027-01-10", "start": "2027-01-10T21:25:00.000Z" }
]
```

Cópia da tabela de jogos da ESPN, gravada por
`assets/js/features/nfl.js` para o widget do iPhone. `date` é o dia do
jogo no fuso do aparelho e `start`, o horário em UTC (`null` se ainda não
foi definido). A agenda nunca lê esta chave de volta: ela não entra na
carga inicial e os avisos do Realtime sobre ela são ignorados.

## 7.10 Campo `importBatchId` em transações

Transações criadas por "Importar CSV" levam `importBatchId` (um uuid por
importação), usado para desfazer a importação inteira. Não há chave nova:
elas ficam em `agenda-fin-transactions`. O saldo que passa de um mês para
o seguinte também não é gravado; é a soma de todas as transações
anteriores ao mês.

---

# 8. Categorias de tarefas --- `agenda-categories`

Cada categoria possui:

``` json
{
  "id": "estudos",
  "name": "Estudos",
  "color": "#DD4040"
}
```

### Estrutura

  Campo     Tipo lógico   Descrição
  --------- ------------- ----------------------------
  `id`      string        Identificador da categoria
  `name`    string        Nome exibido
  `color`   string        Cor hexadecimal

### Categorias padrão

``` text
estudos
trabalho
pessoal
projetos
```

Categorias novas recebem um ID gerado por `makeId()`.

------------------------------------------------------------------------

# 9. Tarefas --- `agenda-tasks`

Cada tarefa normalmente possui:

``` json
{
  "id": "uuid",
  "title": "Nome da tarefa",
  "notes": "Observações",
  "category": "estudos",
  "date": "2026-09-15",
  "done": false,
  "recurrenceGroupId": null,
  "recurrenceIndex": null
}
```

### Campos

  -----------------------------------------------------------------------
  Campo                   Tipo lógico             Descrição
  ----------------------- ----------------------- -----------------------
  `id`                    string                  Identificador da tarefa

  `title`                 string                  Título

  `notes`                 string                  Observações opcionais

  `category`              string                  ID da categoria

  `date`                  string ISO `YYYY-MM-DD` Data da tarefa
                          ou `null`               

  `done`                  boolean                 Indica se foi concluída

  `recurrenceGroupId`     string ou `null`        Identifica uma série
                                                  recorrente

  `recurrenceIndex`       number ou `null`        Posição da ocorrência
                                                  na série
  -----------------------------------------------------------------------

### Tarefas sem repetição

Uma tarefa normal utiliza:

``` json
{
  "recurrenceGroupId": null,
  "recurrenceIndex": null
}
```

### Tarefas recorrentes

A aplicação cria várias tarefas, todas compartilhando:

``` text
recurrenceGroupId
```

e cada uma recebe um:

``` text
recurrenceIndex
```

Repetições disponíveis:

``` text
daily    → 30 ocorrências
weekly   → 12 ocorrências
monthly  → 12 ocorrências
```

### Origens de uma tarefa e campos preenchidos

  -----------------------------------------------------------------------
  Origem                              Campos gravados
  ----------------------------------- -----------------------------------
  Formulário ("Nova tarefa")          Todos, incluindo `notes`,
                                      `recurrenceGroupId` e
                                      `recurrenceIndex`.
  Captura rápida (Ctrl+K)             Todos; `notes` vazio e campos de
                                      repetição `null`. Título, `date` e
                                      `category` vêm da frase digitada.
  Adição rápida do Painel             Só `id`, `title`, `category`,
                                      `date` e `done` (ver abaixo).
  -----------------------------------------------------------------------

**Adiar** (menu da linha da tarefa) altera apenas `date`: hoje,
amanhã, próxima segunda ou `null` (sem data). Não há registro de
histórico do adiamento.

### Observação sobre tarefas criadas pela adição rápida do Painel

Os campos "Adicionar…" do Painel criam objetos menores, sem preencher
explicitamente `notes`, `recurrenceGroupId` e `recurrenceIndex`.

Exemplo:

``` json
{
  "id": "uuid",
  "title": "Estudar",
  "category": "estudos",
  "date": "2026-09-15",
  "done": false
}
```

Portanto, o código deve continuar tratando esses campos como
potencialmente ausentes.

`doneAt` (`AAAA-MM-DD`) é gravado ao concluir uma tarefa e removido ao
desmarcar. Tarefas concluídas antes de 2027-01-01 não têm o campo; para
elas o rewind usa `date`.

------------------------------------------------------------------------

# 10. Categorias financeiras --- `agenda-fin-categories`

Cada categoria financeira possui:

``` json
{
  "id": "alimentacao",
  "name": "Alimentação",
  "color": "#DDDD40",
  "budget": null
}
```

### Campos

  Campo      Tipo lógico        Descrição
  ---------- ------------------ -------------------
  `id`       string             Identificador
  `name`     string             Nome da categoria
  `color`    string             Cor hexadecimal
  `budget`   number ou `null`   Orçamento mensal

### Categorias padrão

``` text
alimentacao
transporte
moradia
lazer
faculdade
salario
outros
```

Categorias financeiras podem receber um orçamento mensal.

Exemplo:

``` json
{
  "id": "lazer",
  "name": "Lazer",
  "color": "#C79E23",
  "budget": 500
}
```

------------------------------------------------------------------------

# 11. Transações financeiras --- `agenda-fin-transactions`

Cada transação possui:

``` json
{
  "id": "uuid",
  "description": "Mercado",
  "amount": 150.50,
  "type": "expense",
  "category": "alimentacao",
  "date": "2026-09-15",
  "installmentGroupId": null,
  "installmentIndex": null,
  "installmentTotal": null
}
```

### Campos

  -----------------------------------------------------------------------
  Campo                   Tipo lógico             Descrição
  ----------------------- ----------------------- -----------------------
  `id`                    string                  Identificador da
                                                  transação

  `description`           string                  Descrição

  `amount`                number                  Valor em reais

  `type`                  `"expense"` ou          Saída ou entrada
                          `"income"`              

  `category`              string                  ID da categoria
                                                  financeira

  `date`                  string ISO `YYYY-MM-DD` Data

  `installmentGroupId`    string ou `null`        Grupo de uma compra
                                                  parcelada

  `installmentIndex`      number ou `null`        Número da parcela

  `installmentTotal`      number ou `null`        Total de parcelas
  -----------------------------------------------------------------------

------------------------------------------------------------------------

# 12. Compras parceladas

Quando uma compra é parcelada, a aplicação **não salva uma única
transação com um campo de parcelas**.

Ela cria várias transações.

Todas recebem o mesmo:

``` text
installmentGroupId
```

e recebem números diferentes:

``` text
installmentIndex
```

Exemplo conceitual para 3 parcelas:

``` json
[
  {
    "id": "id-1",
    "description": "Compra (1/3)",
    "amount": 100,
    "type": "expense",
    "category": "lazer",
    "date": "2026-09-15",
    "installmentGroupId": "grupo-123",
    "installmentIndex": 1,
    "installmentTotal": 3
  },
  {
    "id": "id-2",
    "description": "Compra (2/3)",
    "amount": 100,
    "type": "expense",
    "category": "lazer",
    "date": "2026-10-15",
    "installmentGroupId": "grupo-123",
    "installmentIndex": 2,
    "installmentTotal": 3
  },
  {
    "id": "id-3",
    "description": "Compra (3/3)",
    "amount": 100,
    "type": "expense",
    "category": "lazer",
    "date": "2026-11-15",
    "installmentGroupId": "grupo-123",
    "installmentIndex": 3,
    "installmentTotal": 3
  }
]
```

O código também trata a diferença de centavos da divisão na última
parcela.

------------------------------------------------------------------------

# 13. Notas --- `agenda-notes`

Cada nota possui atualmente uma estrutura semelhante a:

``` json
{
  "id": "uuid",
  "content": "Texto da nota",
  "contentHtml": "Texto da nota",
  "updatedAt": 1757890000000,
  "x": 20,
  "y": 20,
  "w": 220,
  "h": 220,
  "color": "#FFF3A3"
}
```

### Campos

  Campo           Tipo lógico   Descrição
  --------------- ------------- ---------------------------------------
  `id`            string        Identificador
  `content`       string        Conteúdo textual
  `contentHtml`   string        Conteúdo HTML editável
  `updatedAt`     number        Timestamp JavaScript em milissegundos
  `x`             number        Posição horizontal da nota
  `y`             number        Posição vertical da nota
  `w`             number        Largura
  `h`             number        Altura
  `color`         string        Cor da nota

### `contentHtml`

As notas utilizam um elemento `contenteditable`.

Por isso, `contentHtml` pode conter HTML, inclusive estruturas para
checkboxes.

Exemplo conceitual:

``` html
<div class="aa-note-check-row" contenteditable="false">
  <input type="checkbox" class="aa-note-check">
  <input type="text" class="aa-note-check-label-input">
</div>
```

O campo `content` mantém a versão textual, enquanto `contentHtml` mantém
a representação editável com formatação/checkboxes.

Antes de exibir ou salvar `contentHtml`, o app remove elementos e atributos não permitidos e aceita somente tags de formatação, links seguros e os controles de checklist usados pela interface. HTML colado em uma nota passa pelo mesmo filtro.

A barra de formatação das notas permite negrito, itálico, sublinhado, alinhamento justificado e listas com marcadores. O sanitizador preserva essas tags e os alinhamentos permitidos (`left`, `right`, `center` e `justify`) em blocos de texto.

### Cores das notas

O código possui seis cores padrão:

``` text
#FFF3A3
#FFD1DC
#C9E7FF
#D4F5D4
#FFDDB3
#E3D7FF
```

------------------------------------------------------------------------

# 14. Registros vistos em uma captura antiga do Supabase

Os registros abaixo reproduzem apenas a captura fornecida anteriormente; não confirmam o estado atual do banco.

No screenshot do Table Editor foram observados estes registros:

``` text
agenda-accent-color
agenda-categories
agenda-fin-transactions
agenda-notes
agenda-tasks
agenda-theme
```

Os valores observados incluíam:

``` text
agenda-accent-color → "red"
agenda-fin-transactions → []
agenda-notes → []
agenda-tasks → [...]
agenda-theme → "dark"
```

`agenda-fin-categories`, `agenda-holidays` e `agenda-dashboard-holiday-dismissals` são chaves previstas pelo código atual. Como cada chave é criada no Supabase no primeiro salvamento, sua ausência numa captura antiga não prova que exista um problema.


------------------------------------------------------------------------

# 15. Como a aplicação lê o banco

A aplicação busca um registro através de:

``` javascript
supabaseClient
  .from("kv_store")
  .select("value")
  .eq("user_id", currentUser.id)
  .eq("key", key)
  .maybeSingle();
```

Portanto, conceitualmente:

``` text
usuário autenticado
       ↓
currentUser.id
       ↓
kv_store
       ↓
user_id = currentUser.id
       ↓
key = "agenda-tasks"
       ↓
value
```

Somente o campo `value` é retornado pela função de leitura.

------------------------------------------------------------------------

# 16. Como a aplicação salva no banco

A gravação utiliza `upsert`:

``` javascript
supabaseClient
  .from("kv_store")
  .upsert({
    user_id: currentUser.id,
    key: key,
    value: value,
    updated_at: new Date().toISOString()
  });
```

Isso significa que cada conjunto de dados é enviado como um único valor
JSONB.

Exemplo:

``` text
key:
agenda-tasks

value:
[
  {...},
  {...},
  {...}
]
```

------------------------------------------------------------------------

# 17. Cache local

Além do Supabase, a aplicação utiliza `localStorage`.

No modo autenticado, cada chave local é prefixada com o ID do usuário:

``` text
agenda-user:<auth.users.id>:<key>
```

Isso impede que sessões diferentes no mesmo navegador reutilizem o cache umas das outras. As antigas chaves globais não são importadas automaticamente, para evitar copiar a agenda da primeira conta que entrar para outra conta; os dados já sincronizados no Supabase continuam sendo carregados normalmente.

O valor é serializado com:

``` javascript
JSON.stringify(value)
```

e recuperado com:

``` javascript
JSON.parse(raw)
```

------------------------------------------------------------------------

# 18. Estratégia de sincronização

A aplicação utiliza o seguinte fluxo:

``` text
                    ┌──────────────────┐
                    │    Supabase      │
                    │    kv_store      │
                    └────────┬─────────┘
                             │
                             │ leitura
                             ▼
┌──────────────┐      ┌──────────────┐
│ localStorage │ ←─── │    App JS    │
└──────────────┘      └──────┬───────┘
                             │
                             │ gravação
                             ▼
                    ┌──────────────────┐
                    │    Supabase      │
                    └──────────────────┘
```

### Ao carregar

1.  O código obtém o valor existente no `localStorage`.
2.  Tenta buscar o valor correspondente no Supabase.
3.  Se encontrar o valor remoto, atualiza o `localStorage`.
4. Se a consulta concluir sem encontrar um registro, utiliza o cache local daquela conta ou o valor padrão.
5. Se a consulta falhar, também mantém o cache local, mas marca a sincronização como indisponível.

### Ao salvar

1.  O valor é salvo imediatamente no `localStorage`.
2.  Em seguida, é enviado ao Supabase em segundo plano.
3.  `syncStatus` é atualizado para indicar sucesso ou erro.
4. Gravações da mesma chave são enfileiradas para preservar a ordem. Falhas de leitura e gravação mantêm o indicador de sincronização em erro.

------------------------------------------------------------------------

# 19. Supabase Realtime

A aplicação também cria uma inscrição Realtime para:

``` text
public.kv_store
```

Ela escuta eventos:

``` text
event: "*"
schema: public
table: kv_store
```

Quando uma alteração é recebida, o código verifica o campo `key` e
atualiza o estado correspondente da aplicação.

Os eventos são aceitos somente quando pertencem ao `user_id` da sessão atual. O app ignora ecos de gravações locais com o mesmo conteúdo, evitando redesenhos desnecessários; durante a edição de uma nota, preserva o conteúdo em digitação.

Exemplo:

``` text
Supabase altera:
key = agenda-tasks

        ↓

state.tasks é atualizado

        ↓

interface é renderizada novamente
```

------------------------------------------------------------------------

# 20. Autenticação

A interface também observa mudanças de sessão: sair em outra aba retorna ao login, e uma nova sessão autenticada dispara novo carregamento dos dados.

O projeto utiliza **Supabase Auth**.

O login é feito com e-mail e senha:

``` javascript
supabaseClient.auth.signInWithPassword({
  email: email,
  password: password
});
```

Na inicialização, o projeto verifica a sessão atual:

``` javascript
supabaseClient.auth.getSession()
```

Se não houver usuário autenticado, a aplicação mostra a tela de entrada e cadastro. O formulário cria contas pelo Supabase Auth; habilite os signups e configure as URLs de redirecionamento no painel. A confirmação de e-mail depende da configuração do projeto.

Os dados da aplicação são vinculados ao usuário por:

``` text
auth.users.id
        ↓
kv_store.user_id
```

------------------------------------------------------------------------

# 21. Modelo mental para futuras alterações

Ao alterar o código, lembrar:

### Não existe:

``` text
tasks table
notes table
finance table
categories table
```

### Existe:

``` text
kv_store
```

com diferentes registros:

``` text
agenda-tasks
agenda-categories
agenda-fin-transactions
agenda-fin-categories
agenda-notes
agenda-theme
agenda-accent-color
agenda-holidays
agenda-dashboard-holiday-dismissals
```

E cada registro armazena seu conteúdo inteiro dentro de:

``` text
value jsonb
```

------------------------------------------------------------------------

# 22. Regras importantes para desenvolvimento

1.  **Não criar uma nova tabela SQL para uma funcionalidade sem decidir
    explicitamente mudar a arquitetura.**
2.  Ao adicionar uma nova coleção de dados, normalmente deve-se criar
    uma nova `key`.
3.  O conteúdo dessa `key` deve ser serializável em JSON.
4.  Toda gravação deve manter `user_id = currentUser.id`.
5.  Não remover ou alterar as policies RLS sem revisar a segurança.
6.  Não expor uma chave `service_role` no frontend.
7.  Ao alterar a estrutura de um JSON já existente, considerar dados
    antigos armazenados no Supabase.
8.  Manter compatibilidade com registros antigos quando possível.
9.  Se uma categoria for removida, as tarefas/transações que a utilizam
    precisam ser tratadas antes da remoção.
10. Mudanças em `kv_store` podem ser recebidas pelo Realtime e alterar o
    estado local da aplicação.

------------------------------------------------------------------------

# 23. Pontos que ainda podem ser documentados com uma consulta adicional

A estrutura principal já está documentada, mas estes detalhes **não
foram obtidos pelos screenshots fornecidos**:

-   expressão exata das duas constraints `CHECK`;
-   comportamento `ON DELETE` da foreign key `kv_store_user_id_fkey`;
-   comportamento `ON UPDATE` da foreign key;
-   detalhes completos dos índices além do índice da primary key;
-   A presença atual de cada chave no Supabase, pois a captura consultada é histórica e não mostra o estado atual.

Se esses detalhes forem necessários, devem ser consultados diretamente
no Supabase antes de atualizar esta documentação.

------------------------------------------------------------------------

# 24. Histórico de alterações

  -----------------------------------------------------------------------
  Data                                Alteração
  ----------------------------------- -----------------------------------
  2027-01-01                          Nova chave `agenda-nfl-games` (cópia dos
                                      jogos para o widget do iPhone). Sem
                                      mudança no esquema SQL.
  2027-01-01                          Nova chave `agenda-workouts` (treinos
                                      importados do Mi Fitness ou
                                      digitados). Sem mudança no esquema
                                      SQL.
  2027-01-01                          Campo opcional `freq` em
                                      `agenda-habits` (diário, semanal ou
                                      mensal) e `goal` (vezes por semana ou
                                      mês), e campo opcional `doneAt` em
                                      `agenda-tasks` (dia da conclusão).
                                      Sem mudança no esquema SQL.
  2026-12-04                          Campo opcional `archived: true` em
                                      `agenda-categories` e
                                      `agenda-fin-categories` (categoria
                                      arquivada: fora das listas de escolha
                                      e filtros, mantida nos itens que a
                                      usam). Sem mudança no esquema SQL.
  2026-11-15                          Novas chaves `agenda-focus-sessions`
                                      e `agenda-habits`; campo opcional
                                      `importBatchId` nas transações
                                      importadas de CSV. Sem mudança no
                                      esquema SQL.
  2026-11-15                          Nova chave `agenda-courses`
                                      (disciplinas da faculdade: grade de
                                      aulas, faltas e notas). Sem mudança
                                      no esquema SQL.
  2026-11-08                          Documentação atualizada após o
                                      redesenho: cor de destaque padrão
                                      `amber` e novos presets; painel com
                                      "Próximos 14 dias"; captura rápida
                                      (Ctrl+K) e adiar registrados como
                                      origens/alterações de tarefas. Sem
                                      chaves, campos ou mudança no
                                      esquema SQL.
  2026-10-15                          Migração executada no Supabase para
                                      agendas privadas por conta, cache local
                                      isolado e chave composta no `kv_store`;
                                      cadastro público pelo formulário.
  2026-10-08                          Formatação das notas em cartões com
                                      negrito, itálico, sublinhado,
                                      justificado e listas com marcadores.
  2026-10-08                          Restaurar feriados dispensados do
                                      painel pela lista de ocorrencias;
                                      sem alterar o calendario.
  2026-10-07                          Dispensar feriados somente no painel,
                                      com persistencia por ocorrencia; sem
                                      alterar o calendario nem o esquema SQL.
  2026-10-06                          Atualização do documento para o código
                                      single-user, chave `agenda-holidays`,
                                      sincronização ordenada, Realtime e
                                      filtragem do HTML de notas; sem
                                      mudança no esquema SQL.
  2026-09-15                          Primeira documentação consolidada
                                      da estrutura do `kv_store`, RLS,
                                      Auth, Realtime e formatos JSON
                                      utilizados pelo `index.html`.

  -----------------------------------------------------------------------

------------------------------------------------------------------------

## Resumo rápido

``` text
Supabase
│
├── auth.users
│   └── id (uuid)
│
└── public.kv_store
    ├── user_id     UUID → auth.users.id
    ├── key         TEXT
    │   PRIMARY KEY (user_id, key)
    ├── value       JSONB
    ├── updated_at  TIMESTAMPTZ DEFAULT now()
```

O formulário oferece cadastro pelo Supabase Auth e RLS limita os registros de cada sessão ao próprio `user_id`. Como a agenda é de uso pessoal, recomenda-se desligar novos cadastros nas configurações de Authentication do Supabase; o formulário continua servindo para entrar.

Dados da aplicação:

``` text
agenda-theme
agenda-tasks
agenda-categories
agenda-fin-transactions
agenda-fin-categories
agenda-notes
agenda-accent-color
agenda-holidays
agenda-dashboard-holiday-dismissals
agenda-courses
agenda-focus-sessions
agenda-habits
agenda-workouts
agenda-nfl-games
```

Persistência:

``` text
App
├── localStorage → cache local
└── Supabase     → persistência em nuvem
                     │
                     └── Realtime → sincronização
```

Segurança:

``` text
RLS = ON

authenticated:
├── SELECT → auth.uid() = user_id
├── INSERT → auth.uid() = user_id
├── UPDATE → auth.uid() = user_id
└── DELETE → auth.uid() = user_id
```
