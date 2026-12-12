-- CampoDirecto · fases 1 y 2: catálogo, fincas y cobertura (elementos 1, 2, 3, 4 y 6).
-- El navegador usa la clave publicable: lo que se puede leer lo decide RLS, no la interfaz.

create table public.municipios (
  id text primary key check (id ~ '^[a-z0-9-]+$'),
  nombre text not null unique
);

create table public.zonas_entrega (
  municipio_id text primary key references public.municipios (id),
  costo_envio integer not null check (costo_envio >= 0),
  activa boolean not null default true
);

create table public.ventanas_entrega (
  municipio_id text not null references public.zonas_entrega (municipio_id) on delete cascade,
  hora_inicio time not null,
  hora_fin time not null,
  primary key (municipio_id, hora_inicio),
  check (hora_fin > hora_inicio)
);

create table public.fincas (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  nombre text not null,
  historia text not null default '',
  metodo_cultivo text not null default '',
  municipio_id text not null references public.municipios (id),
  estado text not null default 'pendiente' check (estado in ('pendiente', 'validada', 'rechazada')),
  creado_en timestamptz not null default now()
);

create table public.productos (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  finca_id uuid not null references public.fincas (id),
  nombre text not null,
  descripcion text not null default '',
  categoria text not null check (categoria in ('verduras', 'frutas', 'tuberculos')),
  tipo_cultivo text not null check (tipo_cultivo in ('organico', 'agroecologico', 'tradicional')),
  precio integer not null check (precio > 0),
  unidad text not null default 'kg',
  disponible numeric(10, 2) not null default 0 check (disponible >= 0),
  certificaciones text[] not null default '{}',
  imagen_url text,
  estado text not null default 'publicado' check (estado in ('publicado', 'pausado')),
  actualizado_en timestamptz not null default now()
);

create index fincas_municipio_idx on public.fincas (municipio_id);
create index productos_finca_idx on public.productos (finca_id);

create function public.marcar_actualizado() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.actualizado_en := now();
  return new;
end;
$$;

create trigger productos_actualizado before update on public.productos
for each row execute function public.marcar_actualizado();

alter table public.municipios enable row level security;
alter table public.zonas_entrega enable row level security;
alter table public.ventanas_entrega enable row level security;
alter table public.fincas enable row level security;
alter table public.productos enable row level security;

create policy "lectura pública" on public.municipios for select to anon, authenticated using (true);
create policy "zonas activas" on public.zonas_entrega for select to anon, authenticated using (activa);
create policy "ventanas de zonas activas" on public.ventanas_entrega for select to anon, authenticated
  using (exists (select 1 from public.zonas_entrega z where z.municipio_id = ventanas_entrega.municipio_id and z.activa));
create policy "fincas validadas" on public.fincas for select to anon, authenticated using (estado = 'validada');
create policy "productos publicados de fincas validadas" on public.productos for select to anon, authenticated
  using (
    estado = 'publicado'
    and exists (select 1 from public.fincas f where f.id = productos.finca_id and f.estado = 'validada')
  );

-- Permisos explícitos: solo lectura. La escritura llega con las cuentas (fase 3).
revoke all on public.municipios, public.zonas_entrega, public.ventanas_entrega, public.fincas, public.productos
  from anon, authenticated;
grant select on public.municipios, public.zonas_entrega, public.ventanas_entrega, public.fincas, public.productos
  to anon, authenticated;
