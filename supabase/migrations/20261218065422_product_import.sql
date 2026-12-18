-- Product import (Prompt 23): what we learn about a product from its page and the text model,
-- and one safe way to keep / reorder its photos.

-- ---------- products: new details ----------

alter table public.products
  add column brand text check (char_length(brand) between 1 and 120),
  -- written by the text model from the product page (max 5), then edited by the user
  add column benefits text[] not null default '{}' check (cardinality(benefits) <= 5),
  add column target_customer text check (char_length(target_customer) between 1 and 300),
  add column pain_points text[] not null default '{}' check (cardinality(pain_points) <= 5);

comment on column public.products.brand is 'Brand name from the product page (or typed by the user).';
comment on column public.products.benefits is 'Key benefits (max 5), used to write ad scripts.';
comment on column public.products.target_customer is 'Who the product is for, in one sentence.';
comment on column public.products.pain_points is 'Problems the product solves (max 5).';

-- Imported pages can be priced in any currency (e.g. AED, GBP), not only INR / USD.
alter table public.products drop constraint products_currency_check;
alter table public.products
  add constraint products_currency_check check (currency ~ '^[A-Z]{3}$');

-- Keep text sizes sane. Old rows are cleaned first so the checks can be added.
update public.products set description = left(description, 5000) where char_length(description) > 5000;
update public.products set source_url = null
  where source_url is not null and (source_url !~ '^https?://' or char_length(source_url) > 2000);
alter table public.products
  add constraint products_description_check check (char_length(description) <= 5000),
  add constraint products_source_url_check
    check (source_url ~ '^https?://' and char_length(source_url) <= 2000);

-- ---------- product_images: where an imported photo came from ----------

alter table public.product_images
  add column source_url text check (source_url ~ '^https?://' and char_length(source_url) <= 2000);

comment on column public.product_images.source_url is
  'For scraped photos: the address we copied it from (the file itself is in R2, storage_key).';

-- ---------- save_product_images: keep these photos, in this order ----------
-- p_image_ids = the photos to keep, first = main photo. Every other photo of the product is
-- deleted; their storage keys are returned so the server can delete the files in R2.
-- Security invoker: Row Level Security decides which products the caller can see.

create function public.save_product_images(p_product_id uuid, p_image_ids uuid[])
returns setof text
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if not exists (select 1 from public.products where id = p_product_id) then
    raise exception 'Product not found' using errcode = 'P0002';
  end if;
  if p_image_ids is null or cardinality(p_image_ids) <> (select count(distinct id) from unnest(p_image_ids) as id) then
    raise exception 'Each photo can only be kept once' using errcode = '22023';
  end if;
  if exists (
    select 1 from unnest(p_image_ids) as kept(id)
    where not exists (
      select 1 from public.product_images
      where product_images.id = kept.id and product_images.product_id = p_product_id
    )
  ) then
    raise exception 'Unknown photo for this product' using errcode = '22023';
  end if;

  update public.product_images as image
    set sort_order = kept.position - 1
    from unnest(p_image_ids) with ordinality as kept(id, position)
    where image.id = kept.id;

  return query
    delete from public.product_images
    where product_id = p_product_id and id <> all (p_image_ids)
    returning storage_key;
end;
$$;

revoke execute on function public.save_product_images(uuid, uuid[]) from public, anon;
grant execute on function public.save_product_images(uuid, uuid[]) to authenticated, service_role;
