import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {test} from 'node:test'
import {PGlite} from '@electric-sql/pglite'

const migration = new URL('../supabase/migrations/202612270001_first_reading.sql', import.meta.url)
const alice='00000000-0000-4000-8000-000000000001'
const bob='00000000-0000-4000-8000-000000000002'
const guest='00000000-0000-4000-8000-000000000003'
const request='10000000-0000-4000-8000-000000000001'
const nextRequest='10000000-0000-4000-8000-000000000002'
const finalRequest='10000000-0000-4000-8000-000000000003'

test('first reading persists, retries once and stays visible only to the owner',async t=>{
  const db=new PGlite()
  t.after(()=>db.close())
  await db.exec(`
    create role anon;
    create role authenticated;
    create schema auth;
    create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql stable as
      $$ select (nullif(current_setting('request.jwt.claims',true),'')::jsonb->>'sub')::uuid $$;
  `)
  await db.exec(`
    create function auth.jwt() returns jsonb language sql stable as
      $$ select nullif(current_setting('request.jwt.claims',true),'')::jsonb $$;
    grant usage on schema auth to authenticated;
  `)
  await db.exec(await readFile(migration,'utf8'))
  await db.query('insert into auth.users values ($1),($2),($3)',[alice,bob,guest])
  await db.exec("insert into private.mvp_invites values ('alice@example.test'),('bob@example.test')")
  const identity=async (sub,email)=>{
    await db.exec('reset role; set role authenticated')
    await db.query("select set_config('request.jwt.claims',$1,false)",[JSON.stringify({sub,email})])
  }
  const rows=async (sql,params=[]) => (await db.query(sql,params)).rows

  await identity(alice,'alice@example.test')
  await db.query("select public.create_mvp_profile('haru','하루')")
  const [{id:book}]=await rows("select public.create_mvp_book('파친코 1','이민진',384) as id")
  const save=(id,seconds,page,note='메모')=>rows('select public.save_mvp_reading($1,$2,$3,$4,$5) as id',[book,id,seconds,page,note])
  const first=await save(request,1320,28)
  assert.deepEqual(await save(request,1320,28),first)
  await assert.rejects(save(request,1320,30),/request_conflict/)
  await assert.rejects(save(nextRequest,0,27),/invalid_reading/)
  await assert.rejects(save(nextRequest,0,28),/invalid_reading/)
  await assert.rejects(save(nextRequest,0,29,'x'.repeat(151)),/check constraint/)
  assert.deepEqual(await rows('select current_page from public.books'),[{current_page:28}])
  const [{read_on:day}]=await rows('select read_on::text from public.reading_records')
  const [stats]=await rows('select * from public.mvp_reading_stats($1,$1)',[day])
  assert.deepEqual([stats.seconds,stats.pages,stats.completed].map(Number),[1320,28,0])
  await save(nextRequest,0,384)
  await save(finalRequest,60,null,'')
  const [after]=await rows('select * from public.mvp_reading_stats($1,$1)',[day])
  assert.deepEqual([after.seconds,after.pages,after.completed].map(Number),[1380,384,1])

  await identity(bob,'bob@example.test')
  await assert.rejects(db.query("select public.create_mvp_profile('haru','보라')"),/duplicate key/)
  await db.query("select public.create_mvp_profile('bora','하루')")
  assert.deepEqual(await rows('select title from public.books'),[])
  assert.deepEqual(await rows('select note from public.reading_records'),[])
  assert.deepEqual(await rows('select * from public.mvp_reading_stats($1,$1)',[day]),[])
  await assert.rejects(save(request,120,30),/book_not_found/)
  await assert.rejects(db.query('update public.books set current_page=1 where id=$1',[book]),/permission denied/)
  await assert.rejects(db.query('select * from private.mvp_invites'),/permission denied/)

  await identity(guest,'guest@example.test')
  assert.deepEqual(await rows('select public.mvp_has_access() as allowed'),[{allowed:false}])
  await assert.rejects(db.query("select public.create_mvp_profile('guest','초대 전')"),/invite_required/)
  await db.exec('reset role; set role anon')
  await assert.rejects(db.query('select * from public.reading_records'),/permission denied/)
})
