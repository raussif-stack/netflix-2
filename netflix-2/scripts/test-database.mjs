import { PGlite } from '@electric-sql/pglite'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const db = new PGlite()
try {
  await db.exec(`
    create role anon;
    create role authenticated;
    create schema auth;
    create table auth.users(id uuid primary key);
    grant usage on schema auth to anon, authenticated;
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    create schema storage;
    create table storage.buckets(id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
    create table storage.objects(bucket_id text, name text, primary key(bucket_id, name));
    alter table storage.objects enable row level security;
    grant usage on schema storage to authenticated, anon;
    grant select, insert, delete on storage.objects to authenticated;
    create function storage.foldername(name text) returns text[] language sql immutable as
      $$ select (string_to_array(name, '/'))[1:array_length(string_to_array(name, '/'), 1)-1] $$;
  `)
  await db.exec(fs.readFileSync('supabase/migrations/001_initial.sql', 'utf8'))
  await db.exec(fs.readFileSync('supabase/migrations/002_private_avatars.sql', 'utf8'))
  await db.exec(fs.readFileSync('supabase/migrations/003_catalog_images.sql', 'utf8'))
  await db.exec(fs.readFileSync('supabase/migrations/004_ratings.sql', 'utf8'))
  const seed = fs.readFileSync('supabase/seed/catalog.sql', 'utf8')
  await db.exec(seed)
  await db.exec(seed)
  const result = await db.query('select id, title, custom_title, duration_text, youtube_id from public.episodes order by id')
  const original = JSON.parse(fs.readFileSync('src/data/catalog.json', 'utf8'))
  const expected = original.flatMap(s => s.temporadas.flatMap(t => t.episodios.map(e => ({
    id: s.id + ':' + t.numero + ':' + String(e.numero).padStart(3, '0'),
    title: e.titulo, custom_title: e.descricao || null,
    duration_text: e.duracao === 'A definir' ? null : e.duracao, youtube_id: e.youtubeId || null,
  })))).sort((a,b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0)
  assert.deepEqual(result.rows, expected)
  assert.equal(result.rows.length, 258)
  await db.exec(`
    insert into auth.users values
      ('00000000-0000-4000-8000-000000000001'),
      ('00000000-0000-4000-8000-000000000002'),
      ('00000000-0000-4000-8000-000000000003');
    insert into public.user_roles values ('00000000-0000-4000-8000-000000000003', 'admin');
    set role authenticated;
    select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000001', false);
    insert into public.favorites(user_id,series_id) values ('00000000-0000-4000-8000-000000000001','vida-2');
    insert into public.episode_favorites(user_id,episode_id) values ('00000000-0000-4000-8000-000000000001','vida-2:1:001');
    insert into public.watch_history(user_id,episode_id) values ('00000000-0000-4000-8000-000000000001','vida-2:1:001');
    insert into public.playback_progress(user_id,episode_id,seconds,duration) values ('00000000-0000-4000-8000-000000000001','vida-2:1:001',30,120);
    update public.user_preferences set theme='light' where user_id='00000000-0000-4000-8000-000000000001';
    update public.profiles set display_name='Perfil A' where id='00000000-0000-4000-8000-000000000001';
  `)
  await assert.rejects(() => db.exec("insert into public.favorites values ('00000000-0000-4000-8000-000000000002','vida-2',now())"))
  await assert.rejects(() => db.exec("insert into public.user_roles values ('00000000-0000-4000-8000-000000000001','admin')"))
  await db.exec("update public.series set title='Alterado' where id='vida-2'")
  assert.equal((await db.query("select title from public.series where id='vida-2'")).rows[0].title, 'A VIDA 2%')
  await assert.rejects(() => db.exec("select public.set_featured_series('lives-2')"))
  await db.exec("select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',false)")
  assert.equal((await db.query('select count(*)::int as n from public.favorites')).rows[0].n, 0)
  for (const table of ['episode_favorites', 'watch_history', 'playback_progress']) {
    assert.equal((await db.query('select count(*)::int as n from public.' + table)).rows[0].n, 0)
  }
  assert.equal((await db.query("select count(*)::int as n from public.profiles where display_name='Perfil A'")).rows[0].n, 0)
  assert.equal((await db.query("select count(*)::int as n from public.user_preferences where theme='light'")).rows[0].n, 0)
  await assert.rejects(() => db.exec("insert into public.playback_progress(user_id,episode_id,seconds) values ('00000000-0000-4000-8000-000000000001','vida-2:1:002',10)"))
  await db.exec("select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000003',false)")
  await db.exec("insert into storage.objects values ('catalog-images','test.png')")
  await db.exec("update public.series set title='Alterado' where id='vida-2'")
  assert.equal((await db.query("select title from public.series where id='vida-2'")).rows[0].title, 'Alterado')
  await db.exec("select public.set_featured_series('lives-2')")
  assert.deepEqual((await db.query('select id from public.series where featured')).rows, [{ id: 'lives-2' }])
  await db.exec(`
    select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',false);
    insert into storage.objects values ('avatars','00000000-0000-4000-8000-000000000001/photo.png');
  `)
  await assert.rejects(() => db.exec("insert into storage.objects values ('avatars','00000000-0000-4000-8000-000000000002/photo.png')"))
  await db.exec("select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',false)")
  assert.equal((await db.query('select count(*)::int as n from storage.objects')).rows[0].n, 0)
  await db.exec("delete from storage.objects")
  await db.exec("select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',false)")
  await assert.rejects(() => db.exec("insert into storage.objects values ('catalog-images','unauthorized.png')"))
  assert.equal((await db.query("select count(*)::int as n from storage.objects where bucket_id='catalog-images'")).rows[0].n, 0)
  assert.equal((await db.query('select count(*)::int as n from storage.objects')).rows[0].n, 1)
  await db.exec("delete from storage.objects")
  assert.equal((await db.query('select count(*)::int as n from storage.objects')).rows[0].n, 0)
  await db.exec(`insert into public.series_ratings(user_id,series_id,stars) values ('00000000-0000-4000-8000-000000000001','vida-2',5);
    insert into public.episode_ratings(user_id,episode_id,stars) values ('00000000-0000-4000-8000-000000000001','vida-2:1:001',4);`)
  await assert.rejects(() => db.exec("insert into public.series_ratings(user_id,series_id,stars) values ('00000000-0000-4000-8000-000000000002','vida-2',2)"))
  await assert.rejects(() => db.exec("update public.series_ratings set stars=6 where series_id='vida-2'"))
  await db.exec("select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',false)")
  assert.equal((await db.query('select count(*)::int as n from public.series_ratings')).rows[0].n, 0)
  await db.exec("insert into public.series_ratings(user_id,series_id,stars) values ('00000000-0000-4000-8000-000000000002','vida-2',3); reset role; set role anon;")
  const ratings = (await db.query("select average::float as average, vote_count::int as count from public.rating_summaries() where kind='series' and target_id='vida-2'")).rows
  assert.deepEqual(ratings, [{ average: 4, count: 2 }])
  await assert.rejects(() => db.query('select * from public.series_ratings'))
  console.log('PostgreSQL local: catálogo, avaliações e políticas RLS verificadas.')
} finally { await db.close() }
