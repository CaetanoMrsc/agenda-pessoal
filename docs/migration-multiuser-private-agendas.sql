-- Agenda privada por conta: habilita a mesma chave lógica para cada usuário.
-- Faça um backup antes e execute este script no SQL Editor do Supabase.
-- As policies RLS existentes devem continuar limitando user_id a auth.uid().

begin;

alter table public.kv_store
  drop constraint if exists kv_store_pkey;

alter table public.kv_store
  add constraint kv_store_pkey primary key (user_id, key);

commit;
