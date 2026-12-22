-- =========================================================
-- 0161: „Cu colegii” și la clasa a 12-a. O cameră de FlashGame primește și temele de liceu (0160):
-- „liceu” = toate de la clasa a 12-a, plus cele șapte dosare. Tema goală rămâne „toate de la a 8-a”.
-- Restul funcției, neschimbat.
-- =========================================================
create or replace function public._camera_setari(p_joc text, p jsonb)
 returns jsonb
 language plpgsql
 stable
 set search_path to 'public'
as $function$
declare
  v_p    jsonb := case when jsonb_typeof(p) = 'object' then p else '{}'::jsonb end;
  v_tema text := nullif(btrim(coalesce(v_p ->> 'tema', '')), '');
  v_pas  text := coalesce(v_p ->> 'pas', 'singur');
  v_sec  integer;
  v_min  boolean;
  v_niv  integer;
  v_cate integer;
begin
  if coalesce(v_p ->> 'secunde', '0') !~ '^[0-9]{1,3}$' or coalesce(v_p ->> 'nivel', '0') !~ '^[0-9]{1,3}$'
     or coalesce(v_p ->> 'cate', '0') !~ '^[0-9]{1,3}$' or coalesce(v_p ->> 'minus', 'true') not in ('true', 'false')
     or v_pas not in ('singur', 'gazda') then
    raise exception 'camera:setari' using errcode = '22023';
  end if;
  v_sec  := coalesce((v_p ->> 'secunde')::int, case when p_joc = 'verbgame' then 15 else 30 end);
  v_min  := coalesce((v_p ->> 'minus')::boolean, true);
  v_niv  := coalesce((v_p ->> 'nivel')::int, 2);
  v_cate := coalesce((v_p ->> 'cate')::int, 10);
  if p_joc = 'flashgame' then
    if v_sec not in (20, 30, 45)
       or (v_tema is not null
           and v_tema not in ('gramatica', 'literatura', 'narativ', 'liric', 'dramatic', 'texte', 'nonliterar', 'redactare',
                              'liceu', 'opere', 'interpretari', 'critica', 'teorie', 'subiect1a', 'argumentativ', 'corectare')
           and not (v_tema ~ '^text:[a-z0-9-]{2,40}$'
                    and exists (select 1 from public.flash_texte t where t.slug = substr(v_tema, 6) and t.activ))) then
      raise exception 'camera:setari' using errcode = '22023';
    end if;
    return jsonb_build_object('tema', v_tema, 'secunde', v_sec, 'minus', v_min, 'pas', v_pas, 'cate', 10, 'speciale', 2);
  elsif p_joc = 'verbgame' then
    if v_sec not in (10, 15, 20) or v_niv not between 1 and 4 or v_cate not in (10, 20)
       or (v_tema is not null and v_tema not in ('indicativ', 'trecut', 'personale', 'nepersonale')) then
      raise exception 'camera:setari' using errcode = '22023';
    end if;
    if v_tema = 'nepersonale' and v_niv = 4 then
      v_niv := 3;  -- modurile nepersonale n-au persoană (ca `cuBifa` din joc-verb.js)
    end if;
    return jsonb_build_object('tema', v_tema, 'nivel', v_niv, 'secunde', v_sec, 'minus', v_min, 'pas', v_pas, 'cate', v_cate);
  end if;
  raise exception 'camera:joc' using errcode = '22023';
end $function$;
