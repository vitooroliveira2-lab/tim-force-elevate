DO $$
DECLARE definition text;
BEGIN
  SELECT pg_get_functiondef('public.register_contact(uuid,uuid,text,text,text,text,text,text,text)'::regprocedure) INTO definition;
  definition := replace(definition, 'BEGIN' || chr(10) || '  IF auth.uid()', 'BEGIN' || chr(10) || '  _customer := nullif(_customer, ''00000000-0000-0000-0000-000000000000''::uuid);' || chr(10) || '  _cpf := nullif(_cpf, '''');' || chr(10) || '  IF auth.uid()');
  EXECUTE definition;
END $$;