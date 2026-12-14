begin;
create schema if not exists nd_whatsapp;
revoke all on schema nd_whatsapp from public,anon,authenticated;
create table if not exists nd_whatsapp.links(
 phone text primary key, uid uuid unique references auth.users on delete cascade,
 hid uuid references public.households on delete cascade,
 code uuid unique, expires timestamptz);
create table if not exists nd_whatsapp.receipts(
 mid text primary key, created_at timestamptz default now());
create or replace function public.nd_pair(h uuid, token text default '')
returns text language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); p text;
begin
 if u is null or not exists(select from public.household_members where household_id=h and user_id=u) then raise exception 'Sem acesso'; end if;
 if token='remove' then
 delete from nd_whatsapp.links where uid=u;
 elsif token<>'' then
 update nd_whatsapp.links set uid=u,hid=h,code=null,expires=null
 where code=trim(token)::uuid and expires>now() and uid is null;
 if not found then raise exception 'Código inválido ou expirado'; end if;
 end if;
 select phone into p from nd_whatsapp.links where uid=u;
 return coalesce(right(p,4),'');
end $$;
revoke all on function public.nd_pair(uuid,text) from public,anon;
grant execute on function public.nd_pair(uuid,text) to authenticated;

create or replace function public.nd_receive(p text, msg text, op text, descr text, amount numeric, cat text, sent timestamptz)
returns text language plpgsql security definer set search_path='' as $$
declare
 u uuid; h uuid; nm text; k uuid; total numeric; n numeric;
 mon text:=to_char(sent at time zone 'America/Sao_Paulo','YYYY-MM');
begin
 perform pg_advisory_xact_lock(hashtext(p));
 if exists(select from nd_whatsapp.receipts where mid=msg) then return ''; end if;
 select l.uid,l.hid,m.display_name into u,h,nm from nd_whatsapp.links l
 join public.household_members m on m.user_id=l.uid and m.household_id=l.hid
 where l.phone=p for update of l,m;
 if op='check' then return case when u is null then 'no' else 'yes' end; end if;
 insert into nd_whatsapp.receipts(mid) values(msg) on conflict do nothing;
 if not found then return ''; end if;
 if op='unlink' then
 delete from nd_whatsapp.links where phone=p; return 'Vínculo cancelado.';
 end if;
 if u is null then
 if op<>'link' then return 'Envie VINCULAR para conectar sua conta.'; end if;
 k:=gen_random_uuid();
 insert into nd_whatsapp.links(phone,code,expires) values(p,k,now()+interval '10 minutes')
 on conflict(phone) do update set code=excluded.code,expires=excluded.expires,uid=null,hid=null;
 return 'Cole o código no menu WhatsApp do seu aplicativo em até 10 minutos. Não compartilhe com ninguém.'||chr(10)||k;
 end if;
 if op='link' then return 'Este número já está vinculado. Para remover, envie DESVINCULAR.'; end if;
 if op='balance' then
 select count(*) into n from public.household_members where household_id=h;
 select coalesce((select sum(salary) from public.member_settings where household_id=h and user_id=u and month=mon),0)
 +coalesce((select sum(value) from public.extra_income where household_id=h and user_id=u and month=mon),0)
 -coalesce((select sum(case when owner_scope='shared' then value::numeric/n when owner_user_id=u then value else 0 end) from public.expenses where household_id=h and month=mon),0)
 -coalesce((select sum(case when owner_scope='shared' then value::numeric/n when owner_user_id=u then value else 0 end) from public.pending_items where household_id=h and not paid),0) into total;
 return 'Disponível individual após pendências ('||mon||') • R$ '||replace(round(total,2)::text,'.',',');
 end if;
 if op not in ('expense','income','pending') or amount is null or amount<=0 or amount>9999999 or amount<>round(amount,2) or coalesce(length(descr),0) not between 1 and 80 then
 return 'Envie um item por vez. Exemplos: Gastei 50 de gasolina | Recebi 300 de serviço | A pagar 100 de internet | Saldo'; end if;
 nm:=coalesce(nm,'Eu');
 if op='expense' then
 insert into public.expenses(household_id,name,value,category,month,author_id,author_name,owner_scope,owner_user_id)
 values(h,descr,amount,cat,mon,u,nm,'member',u);
 elsif op='pending' then
 insert into public.pending_items(household_id,name,value,paid,author_id,author_name,owner_scope,owner_user_id)
 values(h,descr,amount,false,u,nm,'member',u);
 else
 insert into public.extra_income(household_id,user_id,name,value,month) values(h,u,descr,amount,mon);
 end if;
 return case op when 'expense' then 'Pago • '||cat when 'income' then 'Recebido' else 'A pagar' end||' • '||descr||' • R$ '||replace(round(amount,2)::text,'.',',');
end $$;
revoke all on function public.nd_receive(text,text,text,text,numeric,text,timestamptz) from public,anon,authenticated;
grant execute on function public.nd_receive(text,text,text,text,numeric,text,timestamptz) to service_role;
commit;
