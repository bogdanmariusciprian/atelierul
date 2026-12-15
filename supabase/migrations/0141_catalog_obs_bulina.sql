-- =========================================================
-- Migrarea 0141: „•” ÎN LOC DE „·” LA OBSERVAȚII, ȘI SUB LACĂT.
--
-- Pe 16 dec. 2026 profesorul a cerut ca bucățile din observațiile notelor
-- să fie despărțite cu „•”, nu cu „·”, în toate clasele. Pagina pune de
-- acum „•” și schimbă singură, la deschidere, orice „·” rămas la
-- observații, și în coloanele cu lacăt. Ca paza lacătelor (0138, 0139) să
-- nu socotească asta o schimbare de note, o notă se compară cu „·” citit
-- ca „•”. Orice altă schimbare sub lacăt tot cere codul.
-- Doar înlocuiește o funcție (create or replace); drepturile rămân. Se
-- poate rula de mai multe ori.
-- =========================================================

create or replace function public.catalog_nota_sub_lacat(p_n jsonb)
returns jsonb
language sql
immutable
set search_path = public
as $$
  select case
    when p_n is null or jsonb_typeof(p_n) <> 'object' then p_n
    else replace(((p_n - 'obsFix')
      || case when jsonb_typeof(p_n -> 'lista') = 'array' then jsonb_build_object('lista', (
           select coalesce(jsonb_agg(x order by x ->> 'id'), '[]'::jsonb)
             from jsonb_array_elements(p_n -> 'lista') x))
         else '{}'::jsonb end)::text, '·', '•')::jsonb
  end;
$$;

notify pgrst, 'reload schema';
