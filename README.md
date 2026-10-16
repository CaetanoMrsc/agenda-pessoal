# Agenda Pessoal

Agenda web multiusuário: cada conta do Supabase Auth possui dados privados, isolados por `user_id` e protegidos por RLS. Abra `index.html` no navegador ou publique a pasta mantendo os caminhos relativos.

## Organização do projeto

- `index.html`: ponto de entrada e ordem de carregamento dos scripts.
- `assets/css/app.css`: estilos da aplicação.
- `assets/js/app.js`: inicialização da aplicação e atualização da data ao retornar à aba.
- `assets/js/core/`: constantes e funções auxiliares compartilhadas.
- `assets/js/services/`: persistência local e sincronização com Supabase.
- `assets/js/state/`: estado da aplicação, carregamento dos dados e atualizações em tempo real.
- `assets/js/views/`: conteúdo das telas do painel, calendário, tarefas, finanças e notas.
- `assets/js/components/`: estrutura da interface, linhas de tarefas, modais e atalhos de teclado.
- `assets/js/components/buttons/`: ações dos botões e eventos da interface.
- `assets/js/features/`: autenticação, ações de tarefas e edição das notas.
- `docs/database.md`: documentação da estrutura do banco de dados.
- `docs/migration-multiuser-private-agendas.sql`: migração da chave primária do Supabase para suportar uma chave de dados por usuário.
- `backup/index-before-reorganization.html`: cópia do HTML anterior à reorganização.

Os arquivos JavaScript são carregados em sequência pelo `index.html`; não há etapa de compilação. A aplicação usa Supabase JS pela CDN para autenticação e sincronização na nuvem, além de manter um cache local no navegador.

## Ativação multiusuário

A migração `docs/migration-multiuser-private-agendas.sql` já foi executada no projeto Supabase principal. Para outros ambientes, faça backup e execute o script no SQL Editor antes de publicar esta versão. Confirme que as policies RLS limitam `user_id` a `auth.uid()`. Qualquer pessoa pode criar uma conta pelo formulário: habilite os signups por e-mail no Supabase Auth e configure Site URL e Redirect URLs para o endereço publicado da agenda. Se a confirmação por e-mail estiver habilitada, a pessoa deve confirmar o endereço antes de entrar.
