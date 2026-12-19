-- CampoDirecto · métricas de la plataforma para el panel de administración.
-- Solo cifras agregadas: no devuelve nombres, correos ni direcciones de nadie.

create or replace function public.metricas_plataforma() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.es_administrador() then
    raise exception 'Solo un administrador puede ver las métricas.';
  end if;
  return jsonb_build_object(
    'compradores', (select count(*) from public.perfiles where rol = 'comprador'),
    'productores', (select count(*) from public.perfiles where rol = 'productor'),
    'pedidos', (select count(*) from public.pedidos),
    'ultimos7', (select count(*) from public.pedidos where creado_en >= now() - interval '7 days'),
    'por_estado', coalesce(
      (select jsonb_object_agg(e.estado, e.n) from (
        select estado, count(*) as n from public.pedidos group by estado
      ) e),
      '{}'::jsonb
    ),
    -- Valor de los productos entregados, sin el envío.
    'ventas_entregadas', (select coalesce(sum(subtotal), 0) from public.pedidos where estado = 'entregado'),
    'compradores_con_pedido', (select count(distinct comprador_id) from public.pedidos),
    'compradores_que_repiten', (
      select count(*) from (
        select comprador_id from public.pedidos group by comprador_id having count(*) >= 2
      ) r
    ),
    'publicados', (
      select count(*) from public.productos p
      join public.fincas f on f.id = p.finca_id and f.estado = 'validada'
      where p.estado = 'publicado'
    ),
    'agotados', (
      select count(*) from public.productos p
      join public.fincas f on f.id = p.finca_id and f.estado = 'validada'
      where p.estado = 'publicado' and p.disponible < 1
    )
  );
end;
$$;

revoke execute on function public.metricas_plataforma() from public, anon;
grant execute on function public.metricas_plataforma() to authenticated;
