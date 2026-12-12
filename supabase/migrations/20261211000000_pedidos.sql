-- CampoDirecto · fase 4: finalizar compra y seguir pedidos (elementos 8 y 9).
-- Decisiones del equipo (README): un pedido por finca; el productor entrega; cancelar solo antes de que se prepare;
-- rechazar o cancelar devuelve el inventario; un productor no compra con su cuenta.
-- El pago es contra entrega: aquí no se guarda ningún dato de pago.
--
-- Las tablas solo se leen. Crear y cancelar pasa por funciones que validan todo en el servidor: el navegador
-- manda qué y cuánto, nunca precios ni inventario.

create table public.pedidos (
  id uuid primary key default gen_random_uuid(),
  numero bigint generated always as identity unique,
  comprador_id uuid not null references auth.users (id) on delete cascade,
  finca_id uuid not null references public.fincas (id),
  -- Copias del momento de la compra: lo que se pidió no cambia si después se edita la finca o la dirección.
  finca_nombre text not null,
  estado text not null default 'recibido'
    check (estado in ('recibido', 'preparando', 'en_camino', 'entregado', 'rechazado', 'cancelado')),
  motivo_rechazo text check (char_length(btrim(motivo_rechazo)) between 3 and 300),
  conductor text check (char_length(conductor) <= 80),
  direccion text not null,
  indicaciones text not null default '',
  municipio_id text not null references public.municipios (id),
  fecha_entrega date not null,
  hora_inicio time not null,
  hora_fin time not null,
  costo_envio integer not null check (costo_envio >= 0),
  subtotal integer not null check (subtotal > 0),
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now(),
  -- Rechazado siempre con motivo, y solo rechazado lleva motivo.
  check ((estado = 'rechazado') = (motivo_rechazo is not null))
);

create table public.pedido_lineas (
  pedido_id uuid not null references public.pedidos (id) on delete cascade,
  producto_id uuid not null references public.productos (id),
  nombre text not null,
  unidad text not null,
  precio integer not null check (precio > 0),
  cantidad integer not null check (cantidad > 0),
  primary key (pedido_id, producto_id)
);

create index pedidos_comprador_idx on public.pedidos (comprador_id, creado_en desc);
create index pedidos_finca_idx on public.pedidos (finca_id, creado_en desc);
create index pedido_lineas_producto_idx on public.pedido_lineas (producto_id);

create trigger pedidos_actualizado before update on public.pedidos
for each row execute function public.marcar_actualizado();

alter table public.pedidos enable row level security;
alter table public.pedido_lineas enable row level security;

-- El comprador ve los suyos; el productor, los de su finca (su panel llega en la fase 5).
create policy "ver mis pedidos" on public.pedidos for select to authenticated
  using (
    comprador_id = (select auth.uid())
    or exists (
      select 1 from public.fincas_propietarios p
      where p.finca_id = pedidos.finca_id and p.usuario_id = (select auth.uid())
    )
  );
-- La subconsulta pasa por la política de pedidos: solo se ven las líneas de pedidos visibles.
create policy "ver líneas de mis pedidos" on public.pedido_lineas for select to authenticated
  using (exists (select 1 from public.pedidos x where x.id = pedido_lineas.pedido_id));

revoke all on public.pedidos, public.pedido_lineas from anon, authenticated;
grant select on public.pedidos, public.pedido_lineas to authenticated;

-- Crea un pedido por finca con las líneas del carrito y descuenta el inventario, todo o nada.
-- p_lineas: [{"producto_id": "<uuid>", "cantidad": <entero>}, ...]
create function public.crear_pedidos(p_direccion uuid, p_fecha date, p_hora_inicio time, p_lineas jsonb)
returns table (creado_id uuid, creado_numero bigint)
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  -- Colombia no cambia de hora: UTC-5 fijo, sin depender de la base de husos horarios.
  hoy date := (now() at time zone interval '-05:00')::date;
  destino record;
  envio integer;
  fin time;
  falta record;
  grupo record;
begin
  if uid is null then
    raise exception 'Ingresa para hacer tu pedido.';
  end if;
  if not exists (select 1 from public.perfiles where perfiles.id = uid and perfiles.rol = 'comprador') then
    raise exception 'Solo las cuentas de comprador pueden hacer pedidos.';
  end if;

  select d.direccion, d.indicaciones, d.municipio_id into destino
  from public.direcciones d where d.id = p_direccion and d.usuario_id = uid;
  if not found then
    raise exception 'Elige una de tus direcciones guardadas.';
  end if;

  select z.costo_envio into envio from public.zonas_entrega z where z.municipio_id = destino.municipio_id and z.activa;
  if not found then
    raise exception 'Aún no entregamos en el municipio de esa dirección.';
  end if;

  select v.hora_fin into fin from public.ventanas_entrega v
  where v.municipio_id = destino.municipio_id and v.hora_inicio = p_hora_inicio;
  if not found then
    raise exception 'Elige uno de los horarios de entrega de tu zona.';
  end if;

  if p_fecha is null or p_fecha < hoy + 1 or p_fecha > hoy + 7 then
    raise exception 'Elige una fecha de entrega entre mañana y los próximos 7 días.';
  end if;

  -- Forma de las líneas: se revisa antes de convertir para dar un mensaje claro y no un error de tipos.
  if jsonb_typeof(p_lineas) is distinct from 'array' or jsonb_array_length(p_lineas) = 0 then
    raise exception 'Tu carrito está vacío.';
  end if;
  if jsonb_array_length(p_lineas) > 50 then
    raise exception 'Un pedido admite hasta 50 productos distintos.';
  end if;
  if exists (
    select 1 from jsonb_array_elements(p_lineas) l
    where jsonb_typeof(l) is distinct from 'object'
       or coalesce(l ->> 'producto_id', '') !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
       or jsonb_typeof(l -> 'cantidad') is distinct from 'number'
  ) then
    raise exception 'Revisa las cantidades de tu carrito.';
  end if;
  -- Aparte: así la conversión a número solo corre cuando ya se sabe que todas son números.
  if exists (
    select 1 from jsonb_array_elements(p_lineas) l
    where (l ->> 'cantidad')::numeric not between 1 and 1000
       or (l ->> 'cantidad')::numeric <> trunc((l ->> 'cantidad')::numeric)
  ) then
    raise exception 'Revisa las cantidades de tu carrito.';
  end if;
  if (select count(distinct l ->> 'producto_id') from jsonb_array_elements(p_lineas) l) <> jsonb_array_length(p_lineas) then
    raise exception 'Revisa tu carrito: hay productos repetidos.';
  end if;

  -- Bloquea los productos hasta terminar: dos compras al mismo tiempo no pueden vender lo mismo.
  perform 1 from public.productos p
  where p.id in (select c.producto_id from jsonb_to_recordset(p_lineas) as c (producto_id uuid, cantidad integer))
  order by p.id
  for update;

  if exists (
    select 1 from jsonb_to_recordset(p_lineas) as c (producto_id uuid, cantidad integer)
    left join public.productos p on p.id = c.producto_id and p.estado = 'publicado'
    left join public.fincas f on f.id = p.finca_id and f.estado = 'validada'
    where f.id is null
  ) then
    raise exception 'Algunos productos de tu carrito ya no están disponibles. Revisa tu carrito.';
  end if;

  select p.nombre, p.unidad, floor(p.disponible)::integer as quedan into falta
  from jsonb_to_recordset(p_lineas) as c (producto_id uuid, cantidad integer)
  join public.productos p on p.id = c.producto_id
  where c.cantidad > floor(p.disponible)
  order by p.nombre
  limit 1;
  if found then
    if falta.quedan = 0 then
      raise exception '% se agotó. Quítalo de tu carrito para continuar.', falta.nombre;
    end if;
    raise exception 'Solo quedan % % de %. Ajusta la cantidad.', falta.quedan, falta.unidad, falta.nombre;
  end if;

  for grupo in
    select p.finca_id, f.nombre as finca_nombre, sum(p.precio * c.cantidad)::integer as subtotal
    from jsonb_to_recordset(p_lineas) as c (producto_id uuid, cantidad integer)
    join public.productos p on p.id = c.producto_id
    join public.fincas f on f.id = p.finca_id
    group by p.finca_id, f.nombre
    order by f.nombre
  loop
    insert into public.pedidos (
      comprador_id, finca_id, finca_nombre, direccion, indicaciones, municipio_id,
      fecha_entrega, hora_inicio, hora_fin, costo_envio, subtotal
    ) values (
      uid, grupo.finca_id, grupo.finca_nombre, destino.direccion, destino.indicaciones, destino.municipio_id,
      p_fecha, p_hora_inicio, fin, envio, grupo.subtotal
    )
    returning pedidos.id, pedidos.numero into creado_id, creado_numero;

    insert into public.pedido_lineas (pedido_id, producto_id, nombre, unidad, precio, cantidad)
    select creado_id, p.id, p.nombre, p.unidad, p.precio, c.cantidad
    from jsonb_to_recordset(p_lineas) as c (producto_id uuid, cantidad integer)
    join public.productos p on p.id = c.producto_id
    where p.finca_id = grupo.finca_id;

    return next;
  end loop;

  update public.productos p set disponible = p.disponible - c.cantidad
  from jsonb_to_recordset(p_lineas) as c (producto_id uuid, cantidad integer)
  where p.id = c.producto_id;
end;
$$;

-- El comprador cancela mientras el pedido sigue en "recibido"; el inventario vuelve a la finca.
create function public.cancelar_pedido(p_pedido uuid)
returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.pedidos x where x.id = p_pedido and x.comprador_id = auth.uid()) then
    raise exception 'No encontramos ese pedido.';
  end if;

  update public.pedidos x set estado = 'cancelado'
  where x.id = p_pedido and x.estado = 'recibido';
  if not found then
    raise exception 'Este pedido ya no se puede cancelar: la finca ya empezó a prepararlo.';
  end if;

  update public.productos p set disponible = p.disponible + l.cantidad
  from public.pedido_lineas l
  where l.pedido_id = p_pedido and p.id = l.producto_id;
end;
$$;

revoke execute on function public.crear_pedidos(uuid, date, time, jsonb) from public, anon;
revoke execute on function public.cancelar_pedido(uuid) from public, anon;
grant execute on function public.crear_pedidos(uuid, date, time, jsonb) to authenticated;
grant execute on function public.cancelar_pedido(uuid) to authenticated;
