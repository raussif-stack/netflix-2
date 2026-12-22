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
  `)
  await db.exec(fs.readFileSync('supabase/migrations/001_initial.sql', 'utf8'))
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
  `)
  await assert.rejects(() => db.exec("insert into public.favorites values ('00000000-0000-4000-8000-000000000002','vida-2',now())"))
  await assert.rejects(() => db.exec("insert into public.user_roles values ('00000000-0000-4000-8000-000000000001','admin')"))
  await db.exec("update public.series set title='Alterado' where id='vida-2'")
  assert.equal((await db.query("select title from public.series where id='vida-2'")).rows[0].title, 'A VIDA 2%')
  await assert.rejects(() => db.exec("select public.set_featured_series('lives-2')"))
  await db.exec("select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',false)")
  assert.equal((await db.query('select count(*)::int as n from public.favorites')).rows[0].n, 0)
  await db.exec("select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000003',false)")
  await db.exec("update public.series set title='Alterado' where id='vida-2'")
  assert.equal((await db.query("select title from public.series where id='vida-2'")).rows[0].title, 'Alterado')
  await db.exec("select public.set_featured_series('lives-2')")
  assert.deepEqual((await db.query('select id from public.series where featured')).rows, [{ id: 'lives-2' }])
  console.log('PostgreSQL local: seed idempotente, 258 registros idênticos e políticas RLS verificadas.')
} finally { await db.close() }