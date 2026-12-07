-- 0013: Seed:a default hero-CTA-knappar på startsidan ("hem") om den
-- inte redan har några hero-cta-*-block. Detta ersätter de tidigare
-- hårdkodade "Bli medlem" + "Läs om föreningen"-länkarna i Hero.tsx.
--
-- Är idempotent — kör utan effekt om knapparna redan finns.

do $$
declare
  current_blocks jsonb;
  has_cta boolean;
  new_blocks jsonb;
begin
  select blocks into current_blocks
  from energiskap_tjorn.pages
  where slug = 'hem';

  if current_blocks is null then
    return;
  end if;

  -- Finns redan någon hero-cta-*?
  select exists (
    select 1
    from jsonb_array_elements(current_blocks) e
    where (e->>'id') like 'hero-cta-%'
  ) into has_cta;

  if has_cta then
    return;
  end if;

  -- Lägg till två CTA-knappar.
  new_blocks := current_blocks
    || jsonb_build_object(
      'id', 'hero-cta-1-seed',
      'type', 'button',
      'text', 'Bli medlem',
      'href', '/bli-medlem'
    )
    || jsonb_build_object(
      'id', 'hero-cta-2-seed',
      'type', 'button',
      'text', 'Läs om föreningen →',
      'href', '/tjorn/om-foreningen'
    );
  -- jsonb || jsonb merges objects, så vi måste wrappa i array:
  new_blocks := current_blocks
    || jsonb_build_array(
      jsonb_build_object(
        'id', 'hero-cta-1-seed',
        'type', 'button',
        'text', 'Bli medlem',
        'href', '/bli-medlem',
        'variant', 'primary'
      ),
      jsonb_build_object(
        'id', 'hero-cta-2-seed',
        'type', 'button',
        'text', 'Läs om föreningen →',
        'href', '/tjorn/om-foreningen',
        'variant', 'secondary'
      )
    );

  update energiskap_tjorn.pages
  set blocks = new_blocks
  where slug = 'hem';
end $$;
