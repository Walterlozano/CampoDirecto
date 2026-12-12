-- Generado desde src/datos/ejemplo.ts con "npm run seed:generar". No editar a mano.
begin;

insert into public.municipios (id, nombre) values
  ('andalucia', 'Andalucía'),
  ('bugalagrande', 'Bugalagrande'),
  ('cali', 'Cali'),
  ('buga', 'Guadalajara de Buga'),
  ('palmira', 'Palmira'),
  ('riofrio', 'Riofrío'),
  ('roldanillo', 'Roldanillo'),
  ('san-pedro', 'San Pedro'),
  ('sevilla', 'Sevilla'),
  ('trujillo', 'Trujillo'),
  ('tulua', 'Tuluá'),
  ('zarzal', 'Zarzal')
on conflict do nothing;

insert into public.zonas_entrega (municipio_id, costo_envio) values
  ('andalucia', 5000),
  ('bugalagrande', 6000),
  ('buga', 6000),
  ('riofrio', 6500),
  ('san-pedro', 5000),
  ('trujillo', 7500),
  ('tulua', 4000)
on conflict do nothing;

insert into public.ventanas_entrega (municipio_id, hora_inicio, hora_fin) values
  ('andalucia', '08:00', '10:00'),
  ('andalucia', '14:00', '16:00'),
  ('bugalagrande', '14:00', '16:00'),
  ('buga', '08:00', '10:00'),
  ('buga', '14:00', '16:00'),
  ('riofrio', '08:00', '10:00'),
  ('san-pedro', '08:00', '10:00'),
  ('san-pedro', '14:00', '16:00'),
  ('trujillo', '08:00', '10:00'),
  ('tulua', '08:00', '10:00'),
  ('tulua', '14:00', '16:00')
on conflict do nothing;

insert into public.fincas (id, slug, nombre, historia, metodo_cultivo, municipio_id, estado) values
  ('00000001-0000-4000-8000-000000000001', 'finca-la-esperanza', 'Finca La Esperanza', 'Tres generaciones de una misma familia cultivan verduras en la zona rural de Tuluá. Hoy venden su cosecha directamente a hogares y restaurantes cercanos.', 'Cultivo orgánico con abono de compost propio y control natural de plagas.', 'tulua', 'validada'),
  ('00000001-0000-4000-8000-000000000002', 'finca-el-mirador', 'Finca El Mirador', 'Una finca de ladera que empezó con cebolla larga y fue sumando hierbas y hortalizas para abastecer las tiendas de barrio.', 'Cultivo tradicional con rotación de lotes y riego por goteo.', 'andalucia', 'validada'),
  ('00000001-0000-4000-8000-000000000003', 'asociacion-los-alpes', 'Asociación Los Alpes', 'Doce familias campesinas que se unieron para reunir su fruta, acordar precios justos y entregar juntas.', 'Cultivo agroecológico con sombra de árboles nativos y barreras vivas.', 'trujillo', 'validada'),
  ('00000001-0000-4000-8000-000000000004', 'finca-villa-luz', 'Finca Villa Luz', 'Dedicada a raíces y tubérculos de temporada, cosecha cada semana según los pedidos para evitar desperdicio.', 'Cultivo tradicional con siembra escalonada.', 'buga', 'validada'),
  ('00000001-0000-4000-8000-000000000005', 'finca-san-isidro', 'Finca San Isidro', 'Solicitud en revisión.', 'Por verificar.', 'san-pedro', 'pendiente')
on conflict do nothing;

insert into public.productos
  (id, slug, finca_id, nombre, descripcion, categoria, tipo_cultivo, precio, unidad, disponible, certificaciones,
   imagen_url) values
  ('00000002-0000-4000-8000-000000000001', 'tomate-chonto', '00000001-0000-4000-8000-000000000001', 'Tomate chonto', 'Firme y de color parejo, ideal para guisos, salsas y ensaladas. Se cosecha el día antes de la entrega.', 'verduras', 'organico', 3200, 'kg', 120, array['Registro orgánico (dato de ejemplo)']::text[], '/productos/tomate-chonto.png'),
  ('00000002-0000-4000-8000-000000000002', 'cebolla-larga', '00000001-0000-4000-8000-000000000002', 'Cebolla larga', 'Tallos tiernos y hojas verdes, recién cortada y lavada.', 'verduras', 'tradicional', 2500, 'kg', 80, array[]::text[], '/productos/cebolla-larga.png'),
  ('00000002-0000-4000-8000-000000000003', 'aguacate-hass', '00000001-0000-4000-8000-000000000003', 'Aguacate hass', 'Cremoso y de tamaño mediano. Llega firme para madurar en casa en tres o cuatro días.', 'frutas', 'agroecologico', 7800, 'kg', 60, array[]::text[], '/productos/aguacate-hass.png'),
  ('00000002-0000-4000-8000-000000000004', 'yuca', '00000001-0000-4000-8000-000000000004', 'Yuca', 'Blanca y harinosa, de cocción rápida. Para sancocho o frita.', 'tuberculos', 'tradicional', 2200, 'kg', 150, array[]::text[], '/productos/yuca.png'),
  ('00000002-0000-4000-8000-000000000005', 'pimenton-rojo', '00000001-0000-4000-8000-000000000001', 'Pimentón rojo', 'Dulce y carnoso, bueno para asar o comer crudo.', 'verduras', 'organico', 5400, 'kg', 35, array['Registro orgánico (dato de ejemplo)']::text[], '/productos/pimenton-rojo.png'),
  ('00000002-0000-4000-8000-000000000006', 'lulo', '00000001-0000-4000-8000-000000000003', 'Lulo', 'Ácido y aromático, perfecto para jugos y lulada.', 'frutas', 'agroecologico', 5200, 'kg', 45, array[]::text[], '/productos/lulo.png'),
  ('00000002-0000-4000-8000-000000000007', 'cilantro', '00000001-0000-4000-8000-000000000002', 'Cilantro', 'Manojo fresco de hoja pequeña, cortado en la mañana.', 'verduras', 'tradicional', 1500, 'manojo', 70, array[]::text[], '/productos/cilantro.png'),
  ('00000002-0000-4000-8000-000000000008', 'mora', '00000001-0000-4000-8000-000000000003', 'Mora', 'Madura y jugosa, para jugos, postres y mermelada.', 'frutas', 'agroecologico', 6500, 'kg', 28, array[]::text[], '/productos/mora.png'),
  ('00000002-0000-4000-8000-000000000009', 'arracacha', '00000001-0000-4000-8000-000000000004', 'Arracacha', 'Amarilla y suave, para sopas, purés y tortas.', 'tuberculos', 'tradicional', 4300, 'kg', 40, array[]::text[], '/productos/arracacha.png'),
  ('00000002-0000-4000-8000-000000000010', 'habichuela', '00000001-0000-4000-8000-000000000001', 'Habichuela', 'Tierna y sin hebra. La próxima cosecha está en camino.', 'verduras', 'organico', 4100, 'kg', 0, array['Registro orgánico (dato de ejemplo)']::text[], '/productos/habichuela.png'),
  ('00000002-0000-4000-8000-000000000011', 'maracuya', '00000001-0000-4000-8000-000000000003', 'Maracuyá', 'Pulpa abundante y muy aromática.', 'frutas', 'agroecologico', 4600, 'kg', 55, array[]::text[], '/productos/maracuya.png'),
  ('00000002-0000-4000-8000-000000000012', 'papa-criolla', '00000001-0000-4000-8000-000000000004', 'Papa criolla', 'Pequeña y amarilla, para ajiaco o para dorar entera.', 'tuberculos', 'tradicional', 3900, 'kg', 90, array[]::text[], '/productos/papa-criolla.png'),
  ('00000002-0000-4000-8000-000000000013', 'zanahoria', '00000001-0000-4000-8000-000000000002', 'Zanahoria', 'Dulce y crocante, sin hojas y lista para cocinar.', 'verduras', 'tradicional', 2100, 'kg', 100, array[]::text[], '/productos/zanahoria.png'),
  ('00000002-0000-4000-8000-000000000014', 'limon-tahiti', '00000001-0000-4000-8000-000000000004', 'Limón Tahití', 'Jugoso y sin semilla.', 'frutas', 'tradicional', 3300, 'kg', 75, array[]::text[], '/productos/limon-tahiti.png'),
  ('00000002-0000-4000-8000-000000000015', 'espinaca', '00000001-0000-4000-8000-000000000005', 'Espinaca', 'Hoja ancha y tierna.', 'verduras', 'organico', 3000, 'manojo', 20, array[]::text[], null)
on conflict do nothing;

commit;
