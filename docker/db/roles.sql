-- Se ejecuta una sola vez, al crear el volumen de la base de datos (init-scripts de supabase/postgres).
-- Da contraseña a los roles con los que se conectan los servicios. La toma de POSTGRES_PASSWORD (.env).
\set pgpass `echo "$POSTGRES_PASSWORD"`

-- PostgREST (rest) entra como authenticator y cambia a anon / authenticated según el JWT.
alter user authenticator with password :'pgpass';
-- GoTrue (auth) administra el esquema auth.
alter user supabase_auth_admin with password :'pgpass';
