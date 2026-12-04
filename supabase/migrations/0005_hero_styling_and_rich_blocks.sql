-- 0005_hero_styling_and_rich_blocks.sql
-- Lägger till:
--   • pages.hero_box och pages.hero_overlay (tweakar heron inline)
--   • activities: cover_image_path, lead, body_blocks (samma block-system
--     som projekt/grupper), images[] (galleri), facts (faktaruta)
--   • summary har redan ingressrollen på projects/groups — oförändrat

alter table energiskap_tjorn.pages
  add column if not exists hero_box jsonb,
  add column if not exists hero_overlay jsonb;

alter table energiskap_tjorn.activities
  add column if not exists cover_image_path text,
  add column if not exists lead text not null default '',
  add column if not exists body_blocks jsonb not null default '[]'::jsonb;

-- Slug på aktiviteter ska gå att genereras när det är ett "riktigt event".
-- Behöver vara unik när satt, men nullable så ad hoc-rader kan sakna slug.
create unique index if not exists activities_slug_unique
  on energiskap_tjorn.activities (slug)
  where slug is not null;

-- Seed default hero_box så hemmets befintliga sida får en vettig start.
update energiskap_tjorn.pages
   set hero_box = jsonb_build_object(
     'position', 'bottom-left',
     'offset_x', 20,
     'offset_y', 60,
     'max_width', 560,
     'background_color', '#F5EEE0',
     'background_opacity', 1,
     'border_radius', 22,
     'border_width', 2,
     'text_color', '#142028'
   ),
   hero_overlay = jsonb_build_object(
     'color', '#000000',
     'opacity', 0,
     'gradient', 'none'
   )
 where slug = 'hem' and hero_box is null;
