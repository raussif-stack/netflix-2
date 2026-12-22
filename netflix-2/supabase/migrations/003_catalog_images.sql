begin;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('catalog-images', 'catalog-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

do $$
begin
  if not exists (select 1 from storage.buckets where id = 'catalog-images' and public
    and file_size_limit = 5242880 and allowed_mime_types @> array['image/jpeg', 'image/png', 'image/webp']::text[]
    and cardinality(allowed_mime_types) = 3) then
    raise exception 'O bucket catalog-images existente tem configuração incompatível';
  end if;
end;
$$;

create policy catalog_images_admin_read on storage.objects for select to authenticated
using (bucket_id = 'catalog-images' and (select public.is_admin()));
create policy catalog_images_admin_insert on storage.objects for insert to authenticated
with check (bucket_id = 'catalog-images' and (select public.is_admin()));
create policy catalog_images_admin_delete on storage.objects for delete to authenticated
using (bucket_id = 'catalog-images' and (select public.is_admin()));

commit;
