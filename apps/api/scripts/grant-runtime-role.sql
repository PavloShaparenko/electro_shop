SET app.runtime_user = :'app_user';
SET app.runtime_pass = :'app_pass';
SET app.admin_user   = :'admin_user';

DO $$
DECLARE
    v_user  text := current_setting('app.runtime_user');
    v_pass  text := current_setting('app.runtime_pass');
    v_admin text := current_setting('app.admin_user');
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = v_user) THEN
        EXECUTE format(
            'CREATE ROLE %I LOGIN PASSWORD %L NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOREPLICATION',
            v_user, v_pass
        );
    ELSE
        EXECUTE format(
            'ALTER ROLE %I WITH LOGIN PASSWORD %L NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOREPLICATION',
            v_user, v_pass
        );
    END IF;

    EXECUTE format('GRANT CONNECT ON DATABASE %I TO %I', current_database(), v_user);
    EXECUTE format('GRANT USAGE ON SCHEMA public TO %I', v_user);
    EXECUTE format('REVOKE CREATE ON SCHEMA public FROM %I', v_user);
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO %I', v_user);
    EXECUTE format('GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO %I', v_user);

    IF EXISTS (
        SELECT 1
        FROM information_schema.tables
        WHERE table_schema = 'public' AND table_name = 'pgmigrations'
    ) THEN
        EXECUTE format('REVOKE ALL ON TABLE public.pgmigrations FROM %I', v_user);
    END IF;

    EXECUTE format(
        'ALTER DEFAULT PRIVILEGES FOR ROLE %I IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO %I',
        v_admin, v_user
    );
    EXECUTE format(
        'ALTER DEFAULT PRIVILEGES FOR ROLE %I IN SCHEMA public GRANT USAGE, SELECT ON SEQUENCES TO %I',
        v_admin, v_user
    );
END
$$;