-- =========================================================
-- 0162: o întrebare de FlashGame semnalată își spune și clasa (0160), ca legătura din Moderare să ducă la
-- tabelul clasei ei (/teste/clasa-12/ pentru cele de liceu). Semnalările vechi n-o au: sunt toate de la a 8-a.
-- =========================================================
create or replace function public.flash_semnaleaza(p_id uuid, p_motiv text, p_raspuns text default null::text)
 returns void
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare
  v_txt text := nullif(btrim(coalesce(p_motiv, '')), '');
  v_nr integer;
  v_clasa smallint;
begin
  if v_txt is null then
    raise exception 'explicatia e obligatorie';
  end if;
  select nr, clasa into v_nr, v_clasa from public.flash_intrebari where id = p_id;
  if v_nr is null then
    raise exception 'intrebare inexistenta';
  end if;
  insert into public.forum_reports (reporter_id, target_type, target_id, reason, meta)
  values (auth.uid(), 'exercise', p_id, left('FlashGame, întrebarea ' || v_nr || ': ' || v_txt, 500),
          jsonb_build_object('flash', v_nr, 'clasa', v_clasa, 'raspuns', nullif(left(btrim(coalesce(p_raspuns, '')), 120), '')));
end $function$;
