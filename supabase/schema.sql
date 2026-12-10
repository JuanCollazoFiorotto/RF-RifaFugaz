-- Esquema inicial para RifaFugaz.
-- Ejecutar desde el SQL Editor del proyecto Supabase correspondiente.

create extension if not exists pg_cron with schema pg_catalog;

create table if not exists public.sorteos (
  id uuid primary key default gen_random_uuid(),
  organizador_id uuid not null references auth.users (id) on delete cascade,
  titulo text not null,
  descripcion text,
  precio_numero numeric(12, 2) not null default 0 check (precio_numero >= 0),
  numero_inicio integer not null,
  numero_fin integer not null,
  alias_pago text,
  whatsapp_contacto text,
  modo_sorteo text not null default 'QUINIELA'
    check (modo_sorteo in ('BOLILLERO', 'QUINIELA')),
  estado text not null default 'ACTIVO'
    check (estado in ('ACTIVO', 'FINALIZADO')),
  comprobante_loteria_url text,
  created_at timestamptz not null default now(),
  check (numero_inicio <= numero_fin)
);

create table if not exists public.premios (
  id uuid primary key default gen_random_uuid(),
  sorteo_id uuid not null references public.sorteos (id) on delete cascade,
  orden integer not null check (orden > 0),
  descripcion text not null,
  numero_ganador integer,
  puesto_quiniela integer check (puesto_quiniela is null or puesto_quiniela > 0),
  unique (sorteo_id, orden)
);

create table if not exists public.participantes (
  id uuid primary key default gen_random_uuid(),
  sorteo_id uuid not null references public.sorteos (id) on delete cascade,
  nombre text not null,
  telefono text,
  notas text,
  created_at timestamptz not null default now(),
  unique (id, sorteo_id)
);

create table if not exists public.numeros_asignados (
  id uuid primary key default gen_random_uuid(),
  sorteo_id uuid not null references public.sorteos (id) on delete cascade,
  participante_id uuid not null,
  numero integer not null,
  estado_pago text not null default 'RESERVADO'
    check (estado_pago in ('PAGADO', 'RESERVADO')),
  updated_at timestamptz not null default now(),
  unique (sorteo_id, numero),
  foreign key (participante_id, sorteo_id)
    references public.participantes (id, sorteo_id) on delete cascade
);

-- Índices para las consultas por organizador y las relaciones de cada sorteo.
create index if not exists sorteos_organizador_created_at_idx
  on public.sorteos (organizador_id, created_at desc);
create index if not exists premios_sorteo_id_idx
  on public.premios (sorteo_id);
create index if not exists participantes_sorteo_created_at_idx
  on public.participantes (sorteo_id, created_at desc);
create index if not exists numeros_asignados_participante_idx
  on public.numeros_asignados (participante_id, sorteo_id);

alter table public.sorteos enable row level security;
alter table public.premios enable row level security;
alter table public.participantes enable row level security;
alter table public.numeros_asignados enable row level security;

grant select, insert, update, delete on public.sorteos to authenticated;
grant select, insert, update, delete on public.premios to authenticated;
grant select, insert, update, delete on public.participantes to authenticated;
grant select, insert, update, delete on public.numeros_asignados to authenticated;

drop policy if exists "Organizadores gestionan sus sorteos" on public.sorteos;
create policy "Organizadores gestionan sus sorteos"
  on public.sorteos for all to authenticated
  using (organizador_id = (select auth.uid()))
  with check (organizador_id = (select auth.uid()));

drop policy if exists "Organizadores gestionan premios propios" on public.premios;
create policy "Organizadores gestionan premios propios"
  on public.premios for all to authenticated
  using (
    exists (
      select 1 from public.sorteos s
      where s.id = premios.sorteo_id
        and s.organizador_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.sorteos s
      where s.id = premios.sorteo_id
        and s.organizador_id = (select auth.uid())
    )
  );

drop policy if exists "Organizadores gestionan participantes propios" on public.participantes;
create policy "Organizadores gestionan participantes propios"
  on public.participantes for all to authenticated
  using (
    exists (
      select 1 from public.sorteos s
      where s.id = participantes.sorteo_id
        and s.organizador_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.sorteos s
      where s.id = participantes.sorteo_id
        and s.organizador_id = (select auth.uid())
    )
  );

drop policy if exists "Organizadores gestionan números propios" on public.numeros_asignados;
create policy "Organizadores gestionan números propios"
  on public.numeros_asignados for all to authenticated
  using (
    exists (
      select 1 from public.sorteos s
      where s.id = numeros_asignados.sorteo_id
        and s.organizador_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.sorteos s
      where s.id = numeros_asignados.sorteo_id
        and s.organizador_id = (select auth.uid())
    )
  );

-- Bucket público para visualizar comprobantes; solo el propietario puede escribir
-- dentro de la carpeta cuyo nombre coincide con su UUID de Auth.
insert into storage.buckets (id, name, public)
values ('comprobantes-loteria', 'comprobantes-loteria', true)
on conflict (id) do update set public = excluded.public;

drop policy if exists "Lectura pública de comprobantes de lotería" on storage.objects;
create policy "Lectura pública de comprobantes de lotería"
  on storage.objects for select
  using (bucket_id = 'comprobantes-loteria');

drop policy if exists "Propietarios suben comprobantes de lotería" on storage.objects;
create policy "Propietarios suben comprobantes de lotería"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'comprobantes-loteria'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Propietarios actualizan comprobantes de lotería" on storage.objects;
create policy "Propietarios actualizan comprobantes de lotería"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'comprobantes-loteria'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'comprobantes-loteria'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Propietarios eliminan comprobantes de lotería" on storage.objects;
create policy "Propietarios eliminan comprobantes de lotería"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'comprobantes-loteria'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- El modo demo no permite subir comprobantes. Se eliminan diariamente sus rifas,
-- y las filas hijas se eliminan en cascada. El horario usa UTC (03:00).
select cron.schedule(
  'rifafugaz-demo-reset',
  '0 3 * * *',
  $job$
    delete from public.sorteos
    where organizador_id in (
      select id
      from auth.users
      where lower(email) = 'demo@rifafugaz.com'
    );
  $job$
);
