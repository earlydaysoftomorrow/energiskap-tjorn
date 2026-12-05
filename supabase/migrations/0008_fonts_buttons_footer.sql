-- 0008_fonts_buttons_footer.sql
-- Lägger till:
--   • footer_background_color på site_settings
--   • Font-val för rubrik och brödtext (sajtomfattande)
--   • Knappstil (jsonb) för sajtens primära knappar

alter table energiskap_tjorn.site_settings
  add column if not exists footer_background_color text,
  add column if not exists font_heading text not null default 'fraunces'
       check (font_heading in ('fraunces','playfair','dm-serif','space-grotesk')),
  add column if not exists font_body text not null default 'inter'
       check (font_body in ('inter','manrope','lora','source-sans')),
  add column if not exists button_style jsonb not null default
       '{"shape":"pill","background_color":"#142028","text_color":"#F5EEE0","border_width":0,"border_color":"#142028"}'::jsonb;
