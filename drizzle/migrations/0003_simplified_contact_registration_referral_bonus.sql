CREATE OR REPLACE FUNCTION public.award_followup_referral_bonus()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE bonus integer;
BEGIN
  IF NEW.type = 'venda' AND NEW.result = 'venda_indicacao_followup' AND NEW.channel = 'indicacao' AND NEW.customer_id IS NOT NULL
     AND EXISTS (SELECT 1 FROM public.activities a WHERE a.customer_id = NEW.customer_id AND a.seller_id = NEW.seller_id AND a.store_id = NEW.store_id AND a.type = 'follow_up' AND a.created_at <= NEW.created_at)
     AND EXISTS (SELECT 1 FROM public.sales s WHERE s.customer_id = NEW.customer_id AND s.seller_id = NEW.seller_id AND s.store_id = NEW.store_id) THEN
    SELECT points INTO bonus FROM public.scoring_rules WHERE store_id = NEW.store_id AND type = 'indicacao';
    IF coalesce(bonus, 0) > 0 THEN
      INSERT INTO public.points(store_id, seller_id, activity_id, amount, reason, created_at)
      VALUES(NEW.store_id, NEW.seller_id, NEW.id, bonus, 'VENDA POR INDICAÇÃO NO FOLLOW-UP', NEW.created_at);
    END IF;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER trg_followup_referral_bonus AFTER INSERT ON public.activities FOR EACH ROW EXECUTE FUNCTION public.award_followup_referral_bonus();

CREATE OR REPLACE FUNCTION public.register_contact(_seller uuid, _customer uuid, _kind text, _origin text, _name text, _phone text, _cpf text, _plan text, _status text)
RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
DECLARE cid uuid; lid uuid; aid uuid; saleid uuid; sid uuid := public.current_store_id(); gained integer; bonus integer := 0; ts timestamptz := now();
BEGIN
  IF auth.uid() IS NULL OR sid IS NULL THEN RAISE EXCEPTION 'Não autorizado'; END IF;
  IF NOT EXISTS(SELECT 1 FROM public.sellers WHERE id = _seller AND store_id = sid AND active AND (user_id = auth.uid() OR public.is_manager())) THEN RAISE EXCEPTION 'Vendedor inválido'; END IF;
  IF _kind NOT IN ('prospeccao','follow_up','pos_venda') OR _status NOT IN ('interessado','sem_interesse','nao_retornou','visita_agendada','venda_realizada') OR _origin NOT IN ('whatsapp','ligacao','presencial','instagram','cliente_antigo','indicacao') THEN RAISE EXCEPTION 'Confira origem e resultado'; END IF;
  IF length(trim(_name)) < 2 OR length(trim(_name)) > 100 OR _phone !~ '^[0-9]{10,11}$' OR length(trim(_plan)) < 2 OR length(trim(_plan)) > 120 OR (_cpf IS NOT NULL AND _cpf !~ '^[0-9]{11}$') THEN RAISE EXCEPTION 'Confira os dados do cliente'; END IF;
  IF _customer IS NOT NULL THEN
    SELECT id INTO cid FROM public.customers WHERE id = _customer AND seller_id = _seller AND store_id = sid FOR UPDATE;
    IF cid IS NULL THEN RAISE EXCEPTION 'Cliente indisponível'; END IF;
  ELSE
    SELECT id INTO cid FROM public.customers WHERE seller_id = _seller AND store_id = sid AND ((_cpf IS NOT NULL AND cpf = _cpf) OR (_cpf IS NULL AND phone = _phone)) ORDER BY created_at LIMIT 1 FOR UPDATE;
  END IF;
  IF cid IS NULL THEN
    INSERT INTO public.customers(store_id,seller_id,name,phone,whatsapp,cpf,interest,status,last_contact) VALUES(sid,_seller,trim(_name),_phone,_phone,_cpf,trim(_plan),_status,ts) RETURNING id INTO cid;
  ELSE
    UPDATE public.customers SET name=trim(_name),phone=_phone,whatsapp=_phone,cpf=_cpf,interest=trim(_plan),status=_status,last_contact=ts WHERE id=cid;
  END IF;
  IF _kind = 'prospeccao' THEN
    INSERT INTO public.leads(store_id,seller_id,customer_id,origin,interest,status) VALUES(sid,_seller,cid,_origin,trim(_plan),_status) RETURNING id INTO lid;
  ELSE
    UPDATE public.leads SET status=_status,interest=trim(_plan),updated_at=ts WHERE customer_id=cid AND seller_id=_seller;
    UPDATE public.follow_ups SET done=true WHERE customer_id=cid AND seller_id=_seller AND NOT done;
    IF _kind='pos_venda' THEN UPDATE public.after_sales SET done_at=ts,outcome=_status WHERE customer_id=cid AND seller_id=_seller AND done_at IS NULL; END IF;
  END IF;
  INSERT INTO public.activities(store_id,seller_id,customer_id,lead_id,type,channel,result,notes,created_at) VALUES(sid,_seller,cid,lid,CASE WHEN _kind='pos_venda' THEN 'follow_up' ELSE _kind END,_origin,_status,trim(_plan),ts) RETURNING id INTO aid;
  IF _kind='pos_venda' THEN INSERT INTO public.activities(store_id,seller_id,customer_id,type,channel,result,created_at) VALUES(sid,_seller,cid,'pos_venda',_origin,_status,ts); END IF;
  IF _status='venda_realizada' THEN
    INSERT INTO public.sales(store_id,seller_id,customer_id,lead_id,product,category,amount,from_prospection,sold_at) VALUES(sid,_seller,cid,lid,trim(_plan),'outro',0,true,ts) RETURNING id INTO saleid;
    INSERT INTO public.after_sales(store_id,seller_id,customer_id,sale_id,due_at) VALUES(sid,_seller,cid,saleid,ts+interval '7 days');
    INSERT INTO public.activities(store_id,seller_id,customer_id,lead_id,type,channel,result,created_at) VALUES(sid,_seller,cid,lid,'venda',_origin,CASE WHEN _kind IN ('follow_up','pos_venda') AND _origin='indicacao' THEN 'venda_indicacao_followup' ELSE _status END,ts);
  ELSIF _status='visita_agendada' THEN
    INSERT INTO public.activities(store_id,seller_id,customer_id,lead_id,type,channel,result,created_at) VALUES(sid,_seller,cid,lid,'agendamento',_origin,_status,ts);
  END IF;
  SELECT coalesce(sum(p.amount),0)::integer INTO gained FROM public.points p JOIN public.activities a ON a.id=p.activity_id WHERE a.customer_id=cid AND a.seller_id=_seller AND a.created_at=ts;
  SELECT coalesce(sum(p.amount),0)::integer INTO bonus FROM public.points p JOIN public.activities a ON a.id=p.activity_id WHERE a.customer_id=cid AND a.seller_id=_seller AND a.created_at=ts AND p.reason='VENDA POR INDICAÇÃO NO FOLLOW-UP';
  RETURN jsonb_build_object('customer_id',cid,'points',gained,'referral_bonus',bonus);
END $$;
REVOKE ALL ON FUNCTION public.register_contact(uuid,uuid,text,text,text,text,text,text,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.register_contact(uuid,uuid,text,text,text,text,text,text,text) TO authenticated;
COMMENT ON TABLE public.goals IS 'DEPRECATED: targets disabled; use customizable missions.';
COMMENT ON COLUMN public.stores.monthly_goal IS 'DEPRECATED: monetary targets are not used.';
COMMENT ON COLUMN public.sellers.monthly_goal IS 'DEPRECATED: monetary targets are not used.';