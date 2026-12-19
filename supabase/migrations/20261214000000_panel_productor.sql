-- CampoDirecto · fase 5: panel del productor.
-- El productor atiende los pedidos de su finca (avanzar o rechazar) y mantiene su catálogo;
-- el administrador valida o rechaza las fincas nuevas.
-- Igual que en la fase 4, las tablas siguen siendo de solo lectura: todo cambio pasa por funciones que
-- comprueban en el servidor que la finca es de quien llama.
-- Se puede ejecutar más de una vez: reemplaza lo que ya exista, sin tocar los datos.

-- El dueño ve todos sus productos, también los pausados. El público sigue viendo solo los publicados.
drop policy if exists "ver mis productos" on public.productos;
create policy "ver mis productos" on public.productos for select to authenticated
  using (
    exists (
      select 1 from public.fincas_propietarios p
      where p.finca_id = productos.finca_id and p.usuario_id = (select auth.uid())
    )
  );

-- Recibido → En preparación → En camino → Entregado. Al salir hacia el comprador se puede anotar quién entrega.
create or replace function public.avanzar_pedido(p_pedido uuid, p_conductor text default null)
returns text
language plpgsql security definer set search_path = '' as $$
declare
  actual text;
  siguiente text;
  quien text := nullif(btrim(coalesce(p_conductor, '')), '');
begin
  select x.estado into actual
  from public.pedidos x
  join public.fincas_propietarios p on p.finca_id = x.finca_id and p.usuario_id = auth.uid()
  where x.id = p_pedido
  for update of x;
  if not found then
    raise exception 'No encontramos ese pedido.';
  end if;

  siguiente := case actual
    when 'recibido' then 'preparando'
    when 'preparando' then 'en_camino'
    when 'en_camino' then 'entregado'
  end;
  if siguiente is null then
    raise exception 'Este pedido ya terminó: no tiene más pasos.';
  end if;
  if char_length(quien) > 80 then
    raise exception 'El nombre de quien entrega debe tener máximo 80 caracteres.';
  end if;

  update public.pedidos x
  set estado = siguiente,
      conductor = case when siguiente = 'en_camino' then quien else x.conductor end
  where x.id = p_pedido;
  return siguiente;
end;
$$;

-- Rechazar solo antes de que salga de la finca, siempre con motivo; el inventario vuelve.
create or replace function public.rechazar_pedido(p_pedido uuid, p_motivo text)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  motivo text := btrim(coalesce(p_motivo, ''));
begin
  if not exists (
    select 1 from public.pedidos x
    join public.fincas_propietarios p on p.finca_id = x.finca_id and p.usuario_id = auth.uid()
    where x.id = p_pedido
  ) then
    raise exception 'No encontramos ese pedido.';
  end if;
  if char_length(motivo) not between 3 and 300 then
    raise exception 'Escribe el motivo del rechazo: entre 3 y 300 caracteres.';
  end if;

  update public.pedidos x set estado = 'rechazado', motivo_rechazo = motivo
  where x.id = p_pedido and x.estado in ('recibido', 'preparando');
  if not found then
    raise exception 'Este pedido ya no se puede rechazar: ya salió de la finca o terminó.';
  end if;

  update public.productos p set disponible = p.disponible + l.cantidad
  from public.pedido_lineas l
  where l.pedido_id = p_pedido and p.id = l.producto_id;
end;
$$;

-- Crea (p_id null) o edita un producto de la finca validada de quien llama. Devuelve su id.
create or replace function public.guardar_producto(
  p_id uuid,
  p_nombre text,
  p_descripcion text,
  p_categoria text,
  p_tipo_cultivo text,
  p_precio integer,
  p_unidad text,
  p_disponible numeric,
  p_publicado boolean
)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  finca uuid;
  v_nombre text := btrim(coalesce(p_nombre, ''));
  v_descripcion text := btrim(coalesce(p_descripcion, ''));
  base text;
  resultado uuid;
begin
  select f.id into finca
  from public.fincas_propietarios p
  join public.fincas f on f.id = p.finca_id
  where p.usuario_id = auth.uid() and f.estado = 'validada';
  if finca is null then
    raise exception 'Tu finca debe estar validada para publicar productos.';
  end if;

  if char_length(v_nombre) not between 2 and 60 then
    raise exception 'El nombre del producto debe tener entre 2 y 60 caracteres.';
  end if;
  if char_length(v_descripcion) > 500 then
    raise exception 'La descripción debe tener máximo 500 caracteres.';
  end if;
  if p_categoria is null or p_categoria not in ('verduras', 'frutas', 'tuberculos') then
    raise exception 'Elige una categoría de la lista.';
  end if;
  if p_tipo_cultivo is null or p_tipo_cultivo not in ('organico', 'agroecologico', 'tradicional') then
    raise exception 'Elige un tipo de cultivo de la lista.';
  end if;
  if p_unidad is null or p_unidad not in ('kg', 'libra', 'manojo', 'unidad', 'docena') then
    raise exception 'Elige una unidad de venta de la lista.';
  end if;
  if p_precio is null or p_precio not between 100 and 1000000 then
    raise exception 'El precio debe estar entre $100 y $1.000.000.';
  end if;
  if p_disponible is null or p_disponible < 0 or p_disponible > 100000 or p_disponible <> trunc(p_disponible) then
    raise exception 'La cantidad disponible debe ser un número entero entre 0 y 100.000.';
  end if;

  if p_id is null then
    base := trim(both '-' from regexp_replace(
      lower(translate(v_nombre, 'áéíóúüñÁÉÍÓÚÜÑ', 'aeiouunAEIOUUN')), '[^a-z0-9]+', '-', 'g'));
    insert into public.productos
      (slug, finca_id, nombre, descripcion, categoria, tipo_cultivo, precio, unidad, disponible, estado)
    values (
      concat_ws('-', nullif(base, ''), left(replace(gen_random_uuid()::text, '-', ''), 8)),
      finca, v_nombre, v_descripcion, p_categoria, p_tipo_cultivo, p_precio, p_unidad, p_disponible,
      case when p_publicado then 'publicado' else 'pausado' end
    )
    returning id into resultado;
  else
    update public.productos x
    set nombre = v_nombre,
        descripcion = v_descripcion,
        categoria = p_categoria,
        tipo_cultivo = p_tipo_cultivo,
        precio = p_precio,
        unidad = p_unidad,
        disponible = p_disponible,
        estado = case when p_publicado then 'publicado' else 'pausado' end
    where x.id = p_id and x.finca_id = finca
    returning x.id into resultado;
    if resultado is null then
      raise exception 'No encontramos ese producto.';
    end if;
  end if;
  return resultado;
end;
$$;

revoke execute on function public.avanzar_pedido(uuid, text) from public, anon;
revoke execute on function public.rechazar_pedido(uuid, text) from public, anon;
revoke execute on function public.guardar_producto(uuid, text, text, text, text, integer, text, numeric, boolean)
  from public, anon;
grant execute on function public.avanzar_pedido(uuid, text) to authenticated;
grant execute on function public.rechazar_pedido(uuid, text) to authenticated;
grant execute on function public.guardar_producto(uuid, text, text, text, text, integer, text, numeric, boolean)
  to authenticated;

-- Administración: validar o rechazar fincas. El rol de administrador solo se da desde la base de datos
-- (crear_perfil nunca lo asigna), así que basta con revisarlo aquí.
create or replace function public.es_administrador() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.perfiles where id = auth.uid() and rol = 'administrador');
$$;

-- Todas las fincas con su productor, para revisarlas. Las pendientes primero.
create or replace function public.fincas_por_revisar()
returns table (
  id uuid, nombre text, municipio_id text, municipio text, estado text, creado_en timestamptz,
  productor text, telefono text, productos bigint
)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.es_administrador() then
    raise exception 'Solo un administrador puede revisar fincas.';
  end if;
  return query
    select f.id, f.nombre, m.id, m.nombre, f.estado, f.creado_en, pe.nombre, pe.telefono,
      (select count(*) from public.productos x where x.finca_id = f.id)
    from public.fincas f
    join public.municipios m on m.id = f.municipio_id
    left join public.fincas_propietarios fp on fp.finca_id = f.id
    left join public.perfiles pe on pe.id = fp.usuario_id
    order by (f.estado = 'pendiente') desc, f.creado_en desc, f.nombre;
end;
$$;

-- Validada: la finca y sus productos publicados aparecen en el catálogo. Rechazada: dejan de aparecer.
create or replace function public.revisar_finca(p_finca uuid, p_estado text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.es_administrador() then
    raise exception 'Solo un administrador puede revisar fincas.';
  end if;
  if p_estado is null or p_estado not in ('validada', 'rechazada') then
    raise exception 'Elige si la finca queda validada o rechazada.';
  end if;
  update public.fincas set estado = p_estado where id = p_finca;
  if not found then
    raise exception 'No encontramos esa finca.';
  end if;
end;
$$;

revoke execute on function public.es_administrador() from public, anon;
revoke execute on function public.fincas_por_revisar() from public, anon;
revoke execute on function public.revisar_finca(uuid, text) from public, anon;
grant execute on function public.es_administrador() to authenticated;
grant execute on function public.fincas_por_revisar() to authenticated;
grant execute on function public.revisar_finca(uuid, text) to authenticated;
