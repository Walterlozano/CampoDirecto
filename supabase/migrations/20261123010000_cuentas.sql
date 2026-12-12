-- CampoDirecto · fase 3: cuentas, roles y direcciones (elemento 7).

create table public.perfiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nombre text not null check (char_length(btrim(nombre)) between 2 and 80),
  telefono text not null default '' check (telefono ~ '^[0-9+ ]{0,20}$'),
  rol text not null default 'comprador' check (rol in ('comprador', 'productor', 'administrador')),
  creado_en timestamptz not null default now()
);

create table public.direcciones (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  direccion text not null check (char_length(btrim(direccion)) between 5 and 160),
  indicaciones text not null default '' check (char_length(indicaciones) <= 200),
  municipio_id text not null references public.municipios (id),
  creado_en timestamptz not null default now()
);

create index direcciones_usuario_idx on public.direcciones (usuario_id);

-- Va aparte de fincas para no publicar qué cuenta es dueña de cada finca.
create table public.fincas_propietarios (
  finca_id uuid primary key references public.fincas (id) on delete cascade,
  usuario_id uuid not null unique references auth.users (id) on delete cascade
);

-- Crea el perfil al registrarse. Los metadatos los escribe el navegador, así que no son de fiar:
-- nunca dan el rol de administrador y una finca nueva siempre empieza pendiente.
create function public.crear_perfil() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  datos jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  rol_pedido text := case when datos ->> 'rol' = 'productor' then 'productor' else 'comprador' end;
  nombre_finca text := btrim(coalesce(datos ->> 'finca', ''));
  base text;
  finca uuid;
begin
  insert into public.perfiles (id, nombre, rol)
  values (new.id, left(coalesce(nullif(btrim(datos ->> 'nombre'), ''), 'Sin nombre'), 80), rol_pedido);

  if rol_pedido = 'productor' then
    if char_length(nombre_finca) not between 3 and 80 then
      raise exception 'El nombre de la finca debe tener entre 3 y 80 caracteres';
    end if;
    base := trim(both '-' from regexp_replace(
      lower(translate(nombre_finca, 'áéíóúüñÁÉÍÓÚÜÑ', 'aeiouunAEIOUUN')), '[^a-z0-9]+', '-', 'g'));
    insert into public.fincas (slug, nombre, municipio_id)
    values (concat_ws('-', nullif(base, ''), left(replace(new.id::text, '-', ''), 12)), nombre_finca, datos ->> 'municipio')
    returning id into finca;
    insert into public.fincas_propietarios (finca_id, usuario_id) values (finca, new.id);
  end if;
  return new;
end;
$$;

revoke execute on function public.crear_perfil() from public, anon, authenticated;

create trigger al_crear_usuario after insert on auth.users
for each row execute function public.crear_perfil();

alter table public.perfiles enable row level security;
alter table public.direcciones enable row level security;
alter table public.fincas_propietarios enable row level security;

create policy "ver mi perfil" on public.perfiles for select to authenticated using (id = (select auth.uid()));
create policy "editar mi perfil" on public.perfiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "ver mis direcciones" on public.direcciones for select to authenticated
  using (usuario_id = (select auth.uid()));
create policy "crear mis direcciones" on public.direcciones for insert to authenticated
  with check (usuario_id = (select auth.uid()));
create policy "borrar mis direcciones" on public.direcciones for delete to authenticated
  using (usuario_id = (select auth.uid()));

create policy "ver mi propiedad" on public.fincas_propietarios for select to authenticated
  using (usuario_id = (select auth.uid()));
create policy "ver mi finca" on public.fincas for select to authenticated
  using (exists (
    select 1 from public.fincas_propietarios p where p.finca_id = fincas.id and p.usuario_id = (select auth.uid())
  ));

-- Permisos por columna: nadie puede cambiar su propio rol.
revoke all on public.perfiles, public.direcciones, public.fincas_propietarios from anon, authenticated;
grant select on public.perfiles, public.direcciones, public.fincas_propietarios to authenticated;
grant update (nombre, telefono) on public.perfiles to authenticated;
grant insert (direccion, indicaciones, municipio_id) on public.direcciones to authenticated;
grant delete on public.direcciones to authenticated;
