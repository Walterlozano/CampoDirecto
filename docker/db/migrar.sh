#!/bin/sh
# Aplica supabase/migrations/*.sql en orden, una sola vez cada una, y después supabase/seed.sql.
# Lo aplicado queda en el esquema supabase_migrations, el mismo que usa la CLI de Supabase.
# La conexión sale de PGHOST, PGPORT, PGUSER, PGPASSWORD y PGDATABASE.
set -eu

CARPETA=${CARPETA_SUPABASE:-/supabase}

ejecutar() { psql -X -q -v ON_ERROR_STOP=1 "$@"; }
consultar() { psql -X -tA -v ON_ERROR_STOP=1 -c "$1"; }

ejecutar <<'SQL'
set client_min_messages = warning;
create schema if not exists supabase_migrations;
create table if not exists supabase_migrations.schema_migrations (version text primary key, statements text[], name text);
create table if not exists supabase_migrations.seed_files (path text primary key, hash text not null);
SQL

aplicadas=0
for archivo in "$CARPETA"/migrations/*.sql; do
  [ -e "$archivo" ] || continue
  base=$(basename "$archivo" .sql)
  version=${base%%_*}
  case $version in
    '' | *[!0-9]*) echo "Nombre de migración inválido: $base (debe ser <número>_<nombre>.sql)" >&2; exit 1 ;;
  esac
  if [ -n "$(consultar "select 1 from supabase_migrations.schema_migrations where version = '$version'")" ]; then
    continue
  fi
  echo "Aplicando migración $base"
  # La migración y su registro van en la misma transacción: si algo falla, no queda nada a medias.
  printf "insert into supabase_migrations.schema_migrations (version, name) values (:'version', :'nombre');\n" |
    ejecutar --single-transaction -v version="$version" -v nombre="${base#*_}" -f "$archivo" -f -
  aplicadas=$((aplicadas + 1))
done
echo "Migraciones nuevas: $aplicadas"

# seed.sql se puede repetir (on conflict do nothing): se vuelve a cargar solo si cambió.
SEED="$CARPETA/seed.sql"
if [ -f "$SEED" ]; then
  hash=$(sha256sum "$SEED" | cut -d ' ' -f 1)
  if [ -z "$(consultar "select 1 from supabase_migrations.seed_files where path = 'seed.sql' and hash = '$hash'")" ]; then
    echo "Cargando datos iniciales (seed.sql)"
    ejecutar -f "$SEED"
    ejecutar -c "insert into supabase_migrations.seed_files (path, hash) values ('seed.sql', '$hash')
                 on conflict (path) do update set hash = excluded.hash"
  fi
fi

# PostgREST guarda el esquema en memoria: que lo vuelva a leer.
ejecutar -c "notify pgrst, 'reload schema'"
echo "Base de datos lista"
