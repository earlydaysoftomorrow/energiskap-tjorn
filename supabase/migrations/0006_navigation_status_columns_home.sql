-- 0006_navigation_status_columns_home.sql
-- Adds:
--   • Toppmenys-styrning på pages (in_nav, nav_order)
--   • Visibility (synlig/dold/arkiverad) på pages, projects, groups, activities, posts
--   • Hero-inställningar (höjd, rubrikplacering, mjuk botten) på alla sido­typer
--   • hero_box + hero_overlay på projects, groups, activities (fanns bara på pages)
--   • activities.ends_at är redan en kolumn — inget behövs där
--   • home_sections på pages för styrning av startsidans komponenter

-- Pages
alter table energiskap_tjorn.pages
  add column if not exists in_nav boolean not null default true,
  add column if not exists nav_order int,
  add column if not exists visibility text not null default 'visible'
       check (visibility in ('visible','hidden','archived')),
  add column if not exists hero_height int not null default 620,
  add column if not exists hero_title_on_image boolean not null default true,
  add column if not exists hero_fade_bottom boolean not null default false,
  add column if not exists home_sections jsonb;

-- Standard-sektioner på startsidan
update energiskap_tjorn.pages
   set home_sections = jsonb_build_array(
     jsonb_build_object('id','feed','type','feed','title','Senaste inlägg från Tjörn','visible',true),
     jsonb_build_object('id','projects','type','projects','title','Pågående projekt','visible',true,'limit',6),
     jsonb_build_object('id','activities','type','activities','title','Kommande aktiviteter','visible',true,'limit',4),
     jsonb_build_object('id','groups','type','groups','title','Grupper och energigemenskaper','visible',true,'limit',3)
   )
 where slug = 'hem' and home_sections is null;

-- Projects
alter table energiskap_tjorn.projects
  add column if not exists visibility text not null default 'visible'
       check (visibility in ('visible','hidden','archived')),
  add column if not exists hero_box jsonb,
  add column if not exists hero_overlay jsonb,
  add column if not exists hero_height int not null default 440,
  add column if not exists hero_title_on_image boolean not null default false,
  add column if not exists hero_fade_bottom boolean not null default true;

-- Groups
alter table energiskap_tjorn.groups
  add column if not exists visibility text not null default 'visible'
       check (visibility in ('visible','hidden','archived')),
  add column if not exists hero_box jsonb,
  add column if not exists hero_overlay jsonb,
  add column if not exists hero_height int not null default 440,
  add column if not exists hero_title_on_image boolean not null default false,
  add column if not exists hero_fade_bottom boolean not null default true;

-- Activities
alter table energiskap_tjorn.activities
  add column if not exists visibility text not null default 'visible'
       check (visibility in ('visible','hidden','archived')),
  add column if not exists hero_box jsonb,
  add column if not exists hero_overlay jsonb,
  add column if not exists hero_height int not null default 380,
  add column if not exists hero_title_on_image boolean not null default false,
  add column if not exists hero_fade_bottom boolean not null default true;

-- Posts
alter table energiskap_tjorn.posts
  add column if not exists visibility text not null default 'visible'
       check (visibility in ('visible','hidden','archived'));

-- Standardordning för existerande standardsidor i toppmenyn
update energiskap_tjorn.pages set nav_order = 1 where slug = 'om-foreningen' and nav_order is null;
update energiskap_tjorn.pages set nav_order = 2, in_nav = true where slug = 'projekt' and nav_order is null;
update energiskap_tjorn.pages set nav_order = 3, in_nav = true where slug = 'grupper' and nav_order is null;
update energiskap_tjorn.pages set nav_order = 4, in_nav = true where slug = 'aktiviteter' and nav_order is null;
-- Hem ska inte visas i toppmenyn (loggan är redan länken dit)
update energiskap_tjorn.pages set in_nav = false where slug = 'hem';
