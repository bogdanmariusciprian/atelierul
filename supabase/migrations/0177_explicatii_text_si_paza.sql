-- =========================================================
-- 0177 · EXPLICAȚIILE ELEVILOR: textul ajunge întreg la toți, iar rescrierea e păzită ca trimiterea
--
-- 1. Elevul scrie text simplu, iar `tests_items.observation` se afișează ca HTML. Scris direct, textul
--    aprobat își pierdea rândurile și tot ce urma după un „<” lipit de o literă („Frumusețe <frumos”).
--    Aprobarea îl trece acum în HTML numai când îl scrie în bancă; în propunere rămâne text simplu,
--    fiindcă acolo se citește ca text și are limita de 2000 de caractere.
-- 2. Politica de rescriere (0087) nu cerea nici dreptul, nici itemul: un elev pornit numai la Câmpina își
--    putea muta propunerea pe un item de la Drept. Cere de acum aceleași lucruri ca trimiterea.
--
-- Nu atinge niciun rând existent. Se poate rula de mai multe ori.
-- =========================================================

create or replace function public.approve_explanation(p_id uuid, p_text text default null)
returns jsonb
language plpgsql security definer set search_path to 'public'
as $$
declare pr public.tests_explanations; txt text; html text;
begin
  if not public.is_admin_user() then
    raise exception 'admin only';
  end if;
  select * into pr from public.tests_explanations
    where id = p_id and status = 'in_asteptare' for update;
  if not found then
    return jsonb_build_object('error', 'propunerea nu mai e în așteptare');
  end if;

  txt := nullif(btrim(coalesce(p_text, pr.text)), '');
  if txt is null or char_length(txt) < 10 then
    return jsonb_build_object('error', 'explicația e prea scurtă');
  end if;
  if not public.item_fara_explicatie(pr.item_id) then
    return jsonb_build_object('error', 'itemul are deja explicație');
  end if;

  -- „&” întâi, altfel s-ar strica semnele puse după el.
  html := replace(replace(replace(txt, '&', '&amp;'), '<', '&lt;'), '>', '&gt;');
  html := replace(replace(html, E'\r', ''), E'\n', '<br>');

  update public.tests_items set observation = html where id = pr.item_id;
  update public.tests_explanations
     set status = 'aprobata', text = txt, decided_at = now(), decided_by = auth.uid()
   where id = pr.id;

  /* Celelalte propuneri pe ACELAȘI item se închid singure: itemul are de acum
     explicație, deci n-ar mai putea fi aprobate oricum. Lăsate deschise, ar fi
     stat în coada ta la nesfârșit, refuzate abia la apăsare. */
  update public.tests_explanations
     set status = 'respinsa', decided_at = now(), decided_by = auth.uid()
   where item_id = pr.item_id and status = 'in_asteptare' and id <> pr.id;

  return jsonb_build_object('ok', true);
end;
$$;
revoke all on function public.approve_explanation(uuid, text) from public, anon;
grant execute on function public.approve_explanation(uuid, text) to authenticated;

drop policy if exists tests_explanations_update_own on public.tests_explanations;
create policy tests_explanations_update_own on public.tests_explanations
  for update using (user_id = auth.uid() and status = 'in_asteptare')
  with check (
    user_id = auth.uid()
    and status = 'in_asteptare'
    and public.poate_propune_la(auth.uid(), exam)
    and public.item_fara_explicatie(item_id)
  );
