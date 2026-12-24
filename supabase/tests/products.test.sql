-- Tests for product import (supabase/migrations/20261218065422_product_import.sql).
--
-- Run:  npm run db:test   (runs on the linked Supabase project)
-- Everything happens inside one transaction that ends with ROLLBACK: nothing is left behind.
-- On success the last result is: all_product_tests_passed = <number of checks>.

begin;

create temporary table test_count (n integer not null);
insert into test_count values (0);
grant select, update on test_count to public;

create function pg_temp.check(ok boolean, what text) returns void
language plpgsql as $$
begin
  if ok is not true then
    raise exception 'TEST FAILED: %', what;
  end if;
  update test_count set n = n + 1;
end;
$$;

-- Runs `sql` and checks that it fails with an error message containing `expected`.
create function pg_temp.check_error(sql text, expected text, what text) returns void
language plpgsql as $$
begin
  execute sql;
  raise exception 'TEST FAILED: % (expected an error, but it worked)', what;
exception
  when others then
    if sqlerrm like 'TEST FAILED:%' then
      raise;
    end if;
    perform pg_temp.check(position(expected in sqlerrm) > 0, format('%s → got "%s"', what, sqlerrm));
end;
$$;

-- ---------- test data: user 1 owns workspace A; user 2 owns workspace B ----------

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-4000-8000-0000000000e1', 'product-test-1@example.com', '{}'),
  ('00000000-0000-4000-8000-0000000000e2', 'product-test-2@example.com', '{}');
insert into public.workspaces (id, name, slug, created_by) values
  ('00000000-0000-4000-8000-0000000000a3', 'Product Test A', 'product-test-a', '00000000-0000-4000-8000-0000000000e1'),
  ('00000000-0000-4000-8000-0000000000b3', 'Product Test B', 'product-test-b', '00000000-0000-4000-8000-0000000000e2');

-- product 1 (3 photos) in A, product 2 (1 photo) in B
insert into public.products (id, workspace_id, name) values
  ('00000000-0000-4000-8000-000000000081', '00000000-0000-4000-8000-0000000000a3', 'Vitamin C serum'),
  ('00000000-0000-4000-8000-000000000082', '00000000-0000-4000-8000-0000000000b3', 'Other serum');
insert into public.product_images (id, workspace_id, product_id, storage_key, source, sort_order) values
  ('00000000-0000-4000-8000-000000000091', '00000000-0000-4000-8000-0000000000a3', '00000000-0000-4000-8000-000000000081', 'workspaces/00000000-0000-4000-8000-0000000000a3/products/1.jpg', 'scraped', 0),
  ('00000000-0000-4000-8000-000000000092', '00000000-0000-4000-8000-0000000000a3', '00000000-0000-4000-8000-000000000081', 'workspaces/00000000-0000-4000-8000-0000000000a3/products/2.jpg', 'scraped', 1),
  ('00000000-0000-4000-8000-000000000093', '00000000-0000-4000-8000-0000000000a3', '00000000-0000-4000-8000-000000000081', 'workspaces/00000000-0000-4000-8000-0000000000a3/products/3.jpg', 'upload', 2),
  ('00000000-0000-4000-8000-000000000094', '00000000-0000-4000-8000-0000000000b3', '00000000-0000-4000-8000-000000000082', 'workspaces/00000000-0000-4000-8000-0000000000b3/products/4.jpg', 'upload', 0);

-- ---------- 1. the new columns accept good values and refuse bad ones ----------

update public.products set
  brand = 'Glow Labs', currency = 'AED', price = 49.5,
  benefits = array['Brighter-looking skin', 'Light, non-sticky feel'],
  target_customer = 'Busy people who want an easy morning routine',
  pain_points = array['Dull-looking skin'], source_url = 'https://glowlabs.in/products/serum'
  where id = '00000000-0000-4000-8000-000000000081';
select pg_temp.check((select currency from public.products where id = '00000000-0000-4000-8000-000000000081') = 'AED',
  'imported details save, in any 3-letter currency');

select pg_temp.check_error($$update public.products set currency = 'rupees' where id = '00000000-0000-4000-8000-000000000081'$$,
  'products_currency_check', 'currency is a 3-letter code');
select pg_temp.check_error($$update public.products set benefits = array['1','2','3','4','5','6'] where id = '00000000-0000-4000-8000-000000000081'$$,
  'products_benefits_check', 'max 5 benefits');
select pg_temp.check_error($$update public.products set pain_points = array['1','2','3','4','5','6'] where id = '00000000-0000-4000-8000-000000000081'$$,
  'products_pain_points_check', 'max 5 pain points');
select pg_temp.check_error($$update public.products set source_url = 'javascript:alert(1)' where id = '00000000-0000-4000-8000-000000000081'$$,
  'products_source_url_check', 'source must be an http(s) address');
select pg_temp.check_error($$update public.products set description = repeat('a', 5001) where id = '00000000-0000-4000-8000-000000000081'$$,
  'products_description_check', 'description max 5000 characters');

-- ---------- 2. save_product_images, as a signed-in member ----------

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000e1","role":"authenticated"}', true);

-- keep photo 3 then photo 1 (photo 2 goes): returns the deleted file's key
select pg_temp.check(
  (select array_agg(key) from public.save_product_images('00000000-0000-4000-8000-000000000081',
     array['00000000-0000-4000-8000-000000000093', '00000000-0000-4000-8000-000000000091']::uuid[]) as key)
    = array['workspaces/00000000-0000-4000-8000-0000000000a3/products/2.jpg'],
  'returns the storage keys of the photos that were dropped');
select pg_temp.check(
  (select array_agg(id order by sort_order) from public.product_images
     where product_id = '00000000-0000-4000-8000-000000000081')
    = array['00000000-0000-4000-8000-000000000093', '00000000-0000-4000-8000-000000000091']::uuid[],
  'kept photos are in the chosen order');

select pg_temp.check_error($$select public.save_product_images('00000000-0000-4000-8000-000000000081',
    array['00000000-0000-4000-8000-000000000093', '00000000-0000-4000-8000-000000000093']::uuid[])$$,
  'only be kept once', 'the same photo can''t be listed twice');
select pg_temp.check_error($$select public.save_product_images('00000000-0000-4000-8000-000000000081',
    array['00000000-0000-4000-8000-000000000094']::uuid[])$$,
  'Unknown photo', 'can''t keep a photo of another product');

-- user 1 can't see (or change) workspace B's product
select pg_temp.check_error($$select public.save_product_images('00000000-0000-4000-8000-000000000082', '{}'::uuid[])$$,
  'Product not found', 'members can''t touch another workspace''s products');
reset role;
select pg_temp.check((select count(*) from public.product_images where product_id = '00000000-0000-4000-8000-000000000082') = 1,
  'workspace B''s photos are untouched');

-- visitors can't call it
set local role anon;
select pg_temp.check_error($$select public.save_product_images('00000000-0000-4000-8000-000000000081', '{}'::uuid[])$$,
  'permission denied', 'visitors can''t call save_product_images');
reset role;

select n as all_product_tests_passed from test_count;

rollback;
