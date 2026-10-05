ALTER TABLE public.missions ADD COLUMN frequency text NOT NULL DEFAULT 'daily' CHECK (frequency IN ('daily','weekly','monthly'));
ALTER TABLE public.customers ADD COLUMN cpf text CHECK (cpf IS NULL OR cpf ~ '^[0-9]{11}$');
COMMENT ON COLUMN public.customers.cpf IS 'Optional Brazilian CPF; access restricted by existing customer row-level policies.';