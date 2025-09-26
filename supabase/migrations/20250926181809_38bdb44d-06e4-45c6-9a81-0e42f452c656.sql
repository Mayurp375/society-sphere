-- Enable RLS on remaining public tables to fix all security issues

-- Get list of all tables in public schema and enable RLS if not already enabled
DO $$
DECLARE
    table_record RECORD;
BEGIN
    -- Enable RLS on all public tables that don't have it enabled
    FOR table_record IN 
        SELECT schemaname, tablename 
        FROM pg_tables 
        WHERE schemaname = 'public'
        AND tablename NOT IN (
            SELECT schemaname||'.'||tablename
            FROM pg_catalog.pg_class c
            JOIN pg_catalog.pg_namespace n ON n.oid = c.relnamespace
            WHERE c.relrowsecurity = true
            AND n.nspname = 'public'
        )
    LOOP
        EXECUTE format('ALTER TABLE %I.%I ENABLE ROW LEVEL SECURITY', table_record.schemaname, table_record.tablename);
    END LOOP;
END
$$;