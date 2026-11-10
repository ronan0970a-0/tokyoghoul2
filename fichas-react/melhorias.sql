-- Rode no Supabase (SQL Editor) DEPOIS de schema.sql e mestre.sql. Pode rodar várias vezes sem erro.

-- 1) Fotos no Supabase Storage (leitura pública por link; só o dono envia/remove na própria pasta)
insert into storage.buckets (id, name, public) values ('fotos', 'fotos', true)
on conflict (id) do update set public = true;
drop policy if exists "fotos leitura" on storage.objects;
create policy "fotos leitura" on storage.objects for select using (bucket_id = 'fotos');
drop policy if exists "fotos envio" on storage.objects;
create policy "fotos envio" on storage.objects for insert to authenticated
  with check (bucket_id = 'fotos' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "fotos remover" on storage.objects;
create policy "fotos remover" on storage.objects for delete to authenticated
  using (bucket_id = 'fotos' and (storage.foldername(name))[1] = auth.uid()::text);

-- 2) Tempo real (aviso de edição simultânea e painel do mestre)
do $$ begin alter publication supabase_realtime add table public.characters; exception when duplicate_object then null; end $$;

-- 3) Rolagens de dados visíveis ao mestre
create table if not exists public.rolls (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
  character_id uuid, char_name text, label text, expr text, total int, flag text default '',
  created_at timestamptz not null default now()
);
create index if not exists rolls_created_idx on public.rolls (created_at desc);
alter table public.rolls enable row level security;
drop policy if exists "rolagem propria" on public.rolls;
create policy "rolagem propria" on public.rolls for insert to authenticated with check (owner = auth.uid());
drop policy if exists "rolagem ver" on public.rolls;
create policy "rolagem ver" on public.rolls for select to authenticated using (owner = auth.uid() or public.is_master());
do $$ begin alter publication supabase_realtime add table public.rolls; exception when duplicate_object then null; end $$;

-- 4) Link de leitura (qualquer pessoa com o link vê a ficha, sem editar e sem login)
create table if not exists public.shares (
  token uuid primary key default gen_random_uuid(),
  character_id uuid not null references public.characters(id) on delete cascade,
  owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.shares enable row level security;
drop policy if exists "dono gerencia link" on public.shares;
create policy "dono gerencia link" on public.shares for all to authenticated
  using (owner = auth.uid() or public.is_master()) with check (owner = auth.uid() or public.is_master());
create or replace function public.get_shared(t uuid) returns jsonb
language sql security definer set search_path = public stable as
$$ select jsonb_build_object('theme', c.theme, 'name', c.name, 'data', c.data)
   from public.shares s join public.characters c on c.id = s.character_id where s.token = t $$;
grant execute on function public.get_shared(uuid) to anon, authenticated;

-- 5) Painel de combate do mestre: altera só as barras (Vida/Sanidade/Fome) sem sobrescrever o resto da ficha
create or replace function public.set_bars(cid uuid, bars jsonb) returns void
language plpgsql security definer set search_path = public as
$$ begin
  update public.characters
     set data = jsonb_set(coalesce(data, '{}'::jsonb), '{bars}', bars, true), updated_at = now()
   where id = cid and (owner = auth.uid() or public.is_master());
end $$;
grant execute on function public.set_bars(uuid, jsonb) to authenticated;
