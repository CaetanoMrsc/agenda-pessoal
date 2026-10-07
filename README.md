# Agenda Pessoal

Aplicação pessoal de página única. Abra `index.html` em um navegador ou publique a pasta mantendo os caminhos relativos.

## Organização

- `index.html`: ponto de entrada da aplicação.
- `assets/css/app.css`: estilos da interface.
- `assets/js/app.js`: lógica da aplicação.
- `database.md`: documentação do banco mantida no local original.
- `docs/database.md`: cópia organizada da documentação do banco.
- `Index antigo/`: versão anterior já existente.
- `backup/index-before-reorganization.html`: cópia byte a byte do HTML antes desta reorganização.

A aplicação ainda carrega Supabase JS pela CDN e precisa de conexão para autenticação e sincronização em nuvem. O cache local continua funcionando no navegador.

## Feriados no calendário

O calendário calcula os feriados nacionais, o feriado estadual do Rio Grande do Sul e os feriados municipais de Porto Alegre. As datas móveis de Sexta-feira da Paixão e Corpus Christi são calculadas a partir da Páscoa. O cálculo é local e funciona sem uma API; pontos facultativos, como Carnaval, não são exibidos como feriados. Use `+ Feriado` para adicionar feriados pessoais, com opção de repetição anual; clique num feriado pessoal do calendário para editar ou excluir. Eles são armazenados em `agenda-holidays`.
