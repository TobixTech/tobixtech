-- Apply after unibix_marketplace_batch.sql.
begin;
alter table public.unibix_marketplace_listings
  add column move_out_sale boolean not null default false;
create index unibix_marketplace_move_out_browse
  on public.unibix_marketplace_listings (price_naira, published_at desc, id desc)
  where state='published' and move_out_sale;
commit;
