import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {test} from 'node:test'
import {PGlite} from '@electric-sql/pglite'
import {heatmapDates, readingLevel, heatmapEnd} from '../lib/reading-heatmap.ts'

const migration = new URL('../supabase/migrations/202612270001_first_reading.sql', import.meta.url)
const editMigration = new URL('../supabase/migrations/202612270002_edit_reading.sql', import.meta.url)
const feedMigration = new URL('../supabase/migrations/202612270003_follow_feed.sql', import.meta.url)
const viewerMigration = new URL('../supabase/migrations/202612270004_viewer_context.sql', import.meta.url)
const continueMigration = new URL('../supabase/migrations/202612270008_continue_reading.sql', import.meta.url)
const notesMigration = new URL('../supabase/migrations/202612270005_private_reading_notes.sql', import.meta.url)
const alice='00000000-0000-4000-8000-000000000001'
const bob='00000000-0000-4000-8000-000000000002'
const guest='00000000-0000-4000-8000-000000000003'
const request='10000000-0000-4000-8000-000000000001'
const nextRequest='10000000-0000-4000-8000-000000000002'
const finalRequest='10000000-0000-4000-8000-000000000003'
const correctionRequest='10000000-0000-4000-8000-000000000004'

async function setup(t) {
  const db=new PGlite()
  t.after(()=>db.close())
  await db.exec(`
    create role anon;
    create role authenticated;
    create schema auth;
    create table auth.users(id uuid primary key, email text);
    create function auth.uid() returns uuid language sql stable as
      $$ select (nullif(current_setting('request.jwt.claims',true),'')::jsonb->>'sub')::uuid $$;
  `)
  await db.exec(`
    create function auth.jwt() returns jsonb language sql stable as
      $$ select nullif(current_setting('request.jwt.claims',true),'')::jsonb $$;
    grant usage on schema auth to authenticated;
  `)
  await db.exec(await readFile(migration,'utf8'))
  await db.query("insert into auth.users values ($1,'alice@example.test'),($2,'bob@example.test'),($3,'guest@example.test')",[alice,bob,guest])
  await db.exec("insert into private.mvp_invites values ('alice@example.test'),('bob@example.test')")
  const identity=async (sub,email)=>{
    await db.exec('reset role; set role authenticated')
    await db.query("select set_config('request.jwt.claims',$1,false)",[JSON.stringify({sub,email})])
  }
  const rows=async (sql,params=[]) => (await db.query(sql,params)).rows
  return {db, identity, rows}
}

test('viewer context distinguishes invitations from profiles and reads only the current viewer', async t => {
  const {db, identity, rows} = await setup(t)
  await db.exec(await readFile(editMigration, 'utf8'))
  await db.exec(await readFile(feedMigration, 'utf8'))
  await db.exec(await readFile(viewerMigration, 'utf8'))
  const context = async () => (await rows('select public.mvp_viewer_context() as viewer'))[0].viewer

  await identity(alice, 'alice@example.test')
  assert.deepEqual(await context(), {allowed: true, profile: null})
  await db.query("select public.create_mvp_profile('haru','하루')")
  assert.deepEqual(await context(), {allowed: true, profile: {handle: 'haru', nickname: '하루'}})

  await identity(bob, 'bob@example.test')
  assert.deepEqual(await context(), {allowed: true, profile: null})
  await identity(guest, 'guest@example.test')
  assert.deepEqual(await context(), {allowed: false, profile: null})

  await db.exec("reset role; delete from private.mvp_invites where email = 'alice@example.test'")
  await identity(alice, 'alice@example.test')
  assert.deepEqual(await context(), {allowed: false, profile: null})

  await db.exec('reset role; set role anon')
  await assert.rejects(context(), /permission denied/)
})

test('first reading persists, retries once and stays visible only to the owner',async t=>{
  const {db, identity, rows} = await setup(t)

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

test('reading edits and deletes replay existing records and keep mutations private', async t => {
  const {db, identity, rows} = await setup(t)
  await identity(alice, 'alice@example.test')
  await db.query("select public.create_mvp_profile('haru','하루')")
  const [{id: book}] = await rows("select public.create_mvp_book('검증용 책','검증용 저자',100) as id")
  const save = async (key, seconds, page, raw) => {
    const args = [book, key, seconds, page, '']
    const sql = raw === undefined
      ? 'select public.save_mvp_reading($1,$2,$3,$4,$5) as id'
      : 'select public.save_mvp_reading($1,$2,$3,$4,$5,$6) as id'
    if (raw !== undefined) args.push(raw)
    return (await rows(sql, args))[0].id
  }
  const first = await save(request, 600, 30)
  const timeOnly = await save(nextRequest, 60, null)

  await db.exec('reset role')
  await db.exec(await readFile(editMigration, 'utf8'))
  await db.exec(await readFile(new URL('../supabase/migrations/202612270007_reading_statistics.sql', import.meta.url), 'utf8'))
  await db.exec(await readFile(new URL('../supabase/migrations/202612270009_shelf_status.sql', import.meta.url), 'utf8'))
  await identity(alice, 'alice@example.test')
  const edit = (id, version, date, seconds, page, fix = false, bookId = book) =>
    db.query('select public.edit_mvp_reading($1,$2,$3,$4,$5,$6,$7,$8)',
      [bookId, id, version, date, seconds, page, fix, ''])
  const remove = (id, version, bookId = book) =>
    db.query('select public.delete_mvp_reading($1,$2,$3)', [bookId, id, version])
  const [{day, earlier, future}] = await rows(`
    select (now() at time zone 'Asia/Seoul')::date::text as day,
      ((now() at time zone 'Asia/Seoul')::date - 1)::text as earlier,
      ((now() at time zone 'Asia/Seoul')::date + 1)::text as future
  `)
  const progress = async () => (await rows('select current_page from public.books where id=$1', [book]))[0].current_page
  const stats = async (from, to = from) => (await rows('select * from public.mvp_reading_stats($1,$2)', [from, to]))
    .map(row => [row.seconds, row.pages, row.completed].map(Number))

  async function checkStatistics(level, complete) {
    const [{view}] = await rows('select public.mvp_statistics_view($1,$1,$1,$1) as view', [day])
    assert.deepEqual(view.period, view.heatmap)
    const cell = view.heatmap[0]
    assert.equal(readingLevel(Number(cell?.seconds ?? 0), Number(cell?.pages ?? 0)), level)
    assert.equal(view.period.reduce((sum, item) => sum + Number(item.completed), 0), complete ? 1 : 0)
    assert.deepEqual(view.completed_books.map(item => [item.book_id, item.read_on]), complete ? [[book, day]] : [])
  }

  const shelf = () => rows('select current_page, shelf_status, completed_on::text from public.mvp_shelf() where id=$1', [book])
  assert.deepEqual(await shelf(), [{current_page: 30, shelf_status: 'reading', completed_on: null}])
  await db.query("select public.mvp_set_shelf_status($1,'paused')", [book])
  assert.equal((await shelf())[0].shelf_status, 'paused')
  await db.query("select public.mvp_set_shelf_status($1,'stopped')", [book])
  assert.equal((await shelf())[0].shelf_status, 'stopped')
  await db.query("select public.mvp_set_shelf_status($1,null)", [book])
  assert.equal(await save(request, 600, 30), first)
  const last = await save(finalRequest, 480, 100, 501)
  await assert.rejects(edit(last, 0, future, 120, 100), /invalid_reading/)
  await assert.rejects(edit(last, 0, day, 120, 101), /invalid_reading/)
  assert.deepEqual(await stats(day), [[1140, 100, 1]])
  await checkStatistics(2, true)
  assert.deepEqual(await shelf(), [{current_page: 100, shelf_status: 'completed', completed_on: day}])
  await edit(first, 0, earlier, 300, 10, true)
  assert.deepEqual(await stats(earlier, day), [[300, 0, 0], [540, 90, 1]])
  assert.equal(await progress(), 100)
  assert.deepEqual(await rows('select reported_page, end_page, original_timer_seconds from public.reading_records where id=$1', [timeOnly]),
    [{reported_page: null, end_page: 10, original_timer_seconds: null}])
  assert.equal(await save(request, 600, 30), first)
  await assert.rejects(edit(first, 0, day, 99, 20), /stale_record/)
  await assert.rejects(remove(first, 0), /stale_record/)

  await edit(last, 0, day, 0, 100, true)
  assert.deepEqual(await rows('select original_timer_seconds from public.reading_records where id=$1', [last]),
    [{original_timer_seconds: 501}])
  assert.deepEqual(await stats(day), [[60, 0, 1]])
  await remove(timeOnly, 0)
  assert.deepEqual(await stats(day), [[0, 0, 1]])
  await checkStatistics(0, true)
  const correction = await save(correctionRequest, 30, null)
  await edit(correction, 0, day, 0, 60, true)
  assert.equal(await progress(), 60)
  assert.deepEqual(await stats(day), [])
  await remove(correction, 1)
  assert.equal(await progress(), 100)
  assert.deepEqual(await stats(day), [[0, 0, 1]])
  await edit(last, 1, day, 60, 80)
  assert.deepEqual(await stats(day), [[60, 70, 0]])
  await checkStatistics(1, false)
  assert.deepEqual(await shelf(), [{current_page: 80, shelf_status: 'reading', completed_on: null}])
  assert.equal(await progress(), 80)

  await identity(bob, 'bob@example.test')
  await db.query("select public.create_mvp_profile('bora','보라')")
  const [{id: bobBook}] = await rows("select public.create_mvp_book('다른 책','검증용 저자',100) as id")
  await checkStatistics(0, false)
  assert.deepEqual(await shelf(), [])
  await assert.rejects(db.query("select public.mvp_set_shelf_status($1,'paused')", [book]), /book_not_available/)
  await assert.rejects(edit(last, 2, day, 60, 22), /record_not_found/)
  await assert.rejects(remove(last, 2), /record_not_found/)
  await assert.rejects(edit(last, 2, day, 60, 22, false, bobBook), /record_not_found/)
  await assert.rejects(remove(last, 2, bobBook), /record_not_found/)
  await assert.rejects(db.query('delete from public.reading_records where id=$1', [last]), /permission denied/)
  await assert.rejects(db.query('update public.reading_records set duration_seconds=0 where id=$1', [last]), /permission denied/)
  await identity(guest, 'guest@example.test')
  await assert.rejects(edit(last, 2, day, 60, 22), /invite_required/)
  await assert.rejects(remove(last, 2), /invite_required/)
  await db.exec('reset role; set role anon')
  await assert.rejects(rows('select public.mvp_statistics_view($1,$1,$1,$1)', [day]), /permission denied/)
  await assert.rejects(edit(last, 2, day, 60, 22), /permission denied/)
  await assert.rejects(remove(last, 2), /permission denied/)

  await identity(alice, 'alice@example.test')
  assert.deepEqual(await stats(day), [[60, 70, 0]])
  await remove(first, 1)
  assert.deepEqual(await stats(earlier, day), [[60, 80, 0]])
  await assert.rejects(save(request, 600, 30), /record_deleted/)
  await remove(last, 2)
  assert.equal(await progress(), 0)
  assert.deepEqual(await stats(earlier, day), [])
  await checkStatistics(0, false)
  assert.deepEqual(await shelf(), [{current_page: 0, shelf_status: 'wanted', completed_on: null}])
})

test('activity applause is idempotent and follows feed permissions', async t => {
  const {db, identity, rows} = await setup(t)
  await db.exec(await readFile(editMigration, 'utf8'))
  await db.exec(await readFile(feedMigration, 'utf8'))
  await db.exec(await readFile(new URL('../supabase/migrations/202612270012_activity_applause.sql', import.meta.url), 'utf8'))
  const owner = () => identity(alice, 'alice@example.test')
  const reader = () => identity(bob, 'bob@example.test')
  await owner()
  await db.query("select public.create_mvp_profile('haru','하루')")
  const [{id: book}] = await rows("select public.create_mvp_book('박수 검증','저자',100) as id")
  const [{id: record}] = await rows("select public.save_mvp_reading($1,$2,60,10,'') as id", [book, request])
  const [{day}] = await rows('select read_on::text as day from public.reading_records where id=$1', [record])
  const group = [book, day]
  const share = (audience, inFeed = true) =>
    db.query('select public.mvp_set_activity_share($1,$2,$3,$4)', [book, record, audience, inFeed])
  const applaud = value => db.query('select public.mvp_set_activity_applause($1,$2,$3)', [...group, value])
  const detail = () => rows('select * from public.mvp_activity_applause_state($1,$2)', group)
  const feed = () => rows(`select item->'applause_count' as count, item->'applauded' as applauded,
    item->>'book_id' as book_id from public.mvp_home_feed_with_applause() as item`)

  await db.query('select public.mvp_set_book_audience($1,true)', [book])
  await share('friends')
  await assert.rejects(applaud(true), /activity_not_available/)
  await reader()
  await db.query("select public.create_mvp_profile('bora','보라')")
  await db.query("select public.mvp_set_follow('haru',true)")
  assert.deepEqual(await detail(), [])
  await assert.rejects(applaud(true), /activity_not_available/)
  await owner()
  await db.query("select public.mvp_set_follow('bora',true)")

  await reader()
  await applaud(true)
  await applaud(true)
  assert.deepEqual(await feed(), [{count: 1, applauded: true, book_id: book}])
  assert.deepEqual(await detail(), [{applause_count: 1, applauded: true, can_applaud: true}])
  await owner()
  assert.deepEqual(await detail(), [{applause_count: 1, applauded: false, can_applaud: false}])
  await reader()
  await applaud(false)
  await applaud(false)
  assert.deepEqual(await feed(), [{count: 0, applauded: false, book_id: book}])
  await applaud(true)

  await owner()
  await db.query("select public.mvp_set_follow('bora',false)")
  assert.deepEqual(await detail(), [{applause_count: 0, applauded: false, can_applaud: false}])
  await reader()
  assert.deepEqual(await feed(), [])
  assert.deepEqual(await detail(), [])
  await assert.rejects(applaud(false), /activity_not_available/)

  await owner()
  const [{id: publicRecord}] = await rows("select public.save_mvp_reading($1,$2,60,20,'') as id", [book, nextRequest])
  await db.query("select public.mvp_set_activity_share($1,$2,'members',true)", [book, publicRecord])
  await reader()
  assert.deepEqual(await feed(), [{count: 0, applauded: false, book_id: book}])
  await applaud(true)
  assert.deepEqual(await detail(), [{applause_count: 1, applauded: true, can_applaud: true}])
  await owner()
  await db.query("select public.mvp_set_activity_share($1,$2,'private',false)", [book, publicRecord])
  await share('members', false)
  await reader()
  assert.equal((await rows('select * from public.mvp_activity_detail($1,$2)', group)).length, 1)
  assert.deepEqual(await detail(), [])
  await assert.rejects(applaud(true), /activity_not_available/)

  await owner()
  await share('members')
  await db.query('select public.mvp_set_book_audience($1,false)', [book])
  await reader()
  assert.deepEqual(await detail(), [])
  await assert.rejects(applaud(true), /activity_not_available/)
  await assert.rejects(rows('select * from private.mvp_activity_applause'), /permission denied/)
  await db.exec('reset role')
  assert.deepEqual(await rows('select * from private.mvp_activity_applause'), [])

  await identity(guest, 'guest@example.test')
  assert.deepEqual(await detail(), [])
  await assert.rejects(applaud(true), /access_required/)
  await db.exec('reset role; set role anon')
  await assert.rejects(detail(), /permission denied/)
  await assert.rejects(applaud(true), /permission denied/)
})

test('feed aggregates only visible records and rechecks access after relationship and sharing changes', async t => {
  const {db, identity, rows} = await setup(t)
  await db.exec(await readFile(editMigration, 'utf8'))
  await identity(alice, 'alice@example.test')
  await db.query("select public.create_mvp_profile('haru','하루')")
  const [{id: book}] = await rows("select public.create_mvp_book('공유 테스트','저자',100) as id")
  const save = async (key, seconds, page, note) => {
    const [{id}] = await rows('select public.save_mvp_reading($1,$2,$3,$4,$5) as id', [book, key, seconds, page, note])
    return id
  }
  const shared = await save(request, 300, 10, '회원 공개')
  const friends = await save(nextRequest, 600, 25, '친구 공개')
  const hidden = await save(finalRequest, 1800, 50, '개인 감상')
  const [{day}] = await rows('select read_on::text as day from public.reading_records where id=$1', [shared])
  await db.exec('reset role')
  // Keep the intended feed order even when fast inserts get the same timestamp.
  await db.query(`update public.reading_records set created_at = case
    when id=$1 then timestamptz '2026-01-01 00:00:00Z'
    when id=$2 then timestamptz '2026-01-01 00:00:01Z'
    else timestamptz '2026-01-01 00:00:02Z' end
    where id in ($1,$2,$3)`, [shared, friends, hidden])
  await db.exec(await readFile(feedMigration, 'utf8'))
  await db.exec(await readFile(notesMigration, 'utf8'))
  await db.exec(await readFile(continueMigration, 'utf8'))

  const owner = () => identity(alice, 'alice@example.test')
  const reader = () => identity(bob, 'bob@example.test')
  const feed = () => rows('select seconds, pages, end_page, note, items from public.mvp_home_feed()')
  const detail = (inFeed = false) => rows('select record_id, note from public.mvp_activity_detail($1,$2,$3)', [book, day, inFeed])
  const audience = p => db.query('select public.mvp_set_book_audience($1,$2)', [book, p])
  const share = (id, visibility, inFeed = true) =>
    db.query('select public.mvp_set_activity_share($1,$2,$3,$4)', [book, id, visibility, inFeed])
  const follow = (handle, on) => db.query('select public.mvp_set_follow($1,$2)', [handle, on])
  const totals = async () => (await feed()).map(item => [Number(item.seconds), Number(item.pages), item.end_page, item.note, item.items])

  await owner()
  assert.deepEqual(await feed(), [])
  assert.deepEqual(await detail(), [])
  await assert.rejects(share(shared, 'members'), /invalid_audience/)
  await audience(true)
  await share(shared, 'members')
  await share(friends, 'friends')
  const addNote = body => rows('insert into public.reading_notes (book_id, body) values ($1,$2) returning id', [book, body])
  await assert.rejects(addNote('   '), /check constraint/)
  const [{id: privateNote}] = await addNote('비공개 노트 원본')
  const readNote = () => rows('select body from public.reading_notes where book_id=$1 and id=$2', [book, privateNote])
  const editNote = () => rows("update public.reading_notes set body='수정한 노트' where book_id=$1 and id=$2 returning body", [book, privateNote])
  const deleteNote = () => rows('delete from public.reading_notes where book_id=$1 and id=$2 returning id', [book, privateNote])
  assert.deepEqual(await readNote(), [{body: '비공개 노트 원본'}])
  assert.deepEqual(await editNote(), [{body: '수정한 노트'}])
  assert.deepEqual(await readNote(), [{body: '수정한 노트'}])
  assert.deepEqual(await totals(), [[900, 25, 25, '친구 공개', 2]])

  await reader()
  await db.query("select public.create_mvp_profile('bora','보라')")
  assert.deepEqual(await rows("select handle from public.mvp_people('하루')"), [{handle: 'haru'}])
  assert.deepEqual(await rows("select handle from public.mvp_people('')"), [])
  assert.deepEqual(await feed(), [])
  assert.deepEqual(await detail(), [{record_id: shared, note:'회원 공개'}])
  assert.deepEqual(await rows('select note from public.reading_records where book_id=$1', [book]), [])
  assert.deepEqual(await rows('select * from public.mvp_activity_share($1)', [hidden]), [])
  await assert.rejects(share(hidden, 'members'), /record_not_found/)
  await assert.rejects(audience(false), /book_not_found/)
  await assert.rejects(follow('bora', true), /profile_not_found/)
  await assert.rejects(db.query('select * from private.mvp_follows'), /permission denied/)
  await follow('haru', true)
  await follow('haru', true)
  assert.deepEqual(await totals(), [[300, 10, 10, '회원 공개', 1]])

  await owner()
  await follow('bora', true)
  await reader()
  assert.deepEqual(await totals(), [[900, 25, 25, '친구 공개', 2]])
  assert.deepEqual((await detail()).map(row => row.record_id), [friends, shared])
  const continueReading = () => rows('select id, current_page from public.mvp_continue_reading()')
  assert.deepEqual(await continueReading(), [])
  const [{id: readerBook}] = await rows("select public.create_mvp_book('내 이어 읽기 책','저자',100) as id")
  assert.deepEqual(await continueReading(), [{id: readerBook, current_page: 0}])
  await db.query("select public.save_mvp_reading($1,$2,120,12,'')", [readerBook, request])
  const [{id: unread}] = await rows("select public.create_mvp_book('나중에 담은 미독 책','저자',100) as id")
  assert.deepEqual((await detail()).map(row => row.record_id), [friends, shared])
  assert.deepEqual(await continueReading(), [{id: readerBook, current_page: 12}])
  assert.deepEqual(await rows('select current_page from public.books where id=$1', [readerBook]), [{current_page: 12}])
  assert.deepEqual(await rows('select current_page from public.books where id=$1', [book]), [])
  await db.query("select public.save_mvp_reading($1,$2,60,17,'')", [readerBook, nextRequest])
  assert.deepEqual(await rows('select pages_read from public.reading_records where request_id=$1', [nextRequest]), [{pages_read: 5}])
  assert.deepEqual(await continueReading(), [{id: readerBook, current_page: 17}])
  await db.query("select public.save_mvp_reading($1,$2,60,100,'')", [readerBook, finalRequest])
  assert.deepEqual(await continueReading(), [{id: unread, current_page: 0}])
  await owner()
  assert.deepEqual(await rows('select current_page from public.books where id=$1', [book]), [{current_page: 50}])
  await reader()
  assert.deepEqual(await rows('select body from public.reading_notes where book_id=$1', [book]), [])
  assert.deepEqual(await readNote(), [])
  assert.deepEqual(await editNote(), [])
  assert.deepEqual(await deleteNote(), [])
  await assert.rejects(addNote('다른 사람의 책'), /row-level security/)
  await db.exec('reset role; set role anon')
  for (const access of [readNote, editNote, deleteNote, () => addNote('로그아웃')]) {
    await assert.rejects(access(), /permission denied/)
  }
  await owner()
  assert.deepEqual(await readNote(), [{body: '수정한 노트'}])
  assert.deepEqual(await deleteNote(), [{id: privateNote}])
  assert.deepEqual(await readNote(), [])
  await owner()
  await follow('bora', false)
  await reader()
  assert.deepEqual(await totals(), [[300, 10, 10, '회원 공개', 1]])
  assert.deepEqual((await detail()).map(row => row.record_id), [shared])

  await owner()
  await share(shared, 'members', false)
  await reader()
  assert.deepEqual(await feed(), [])
  assert.deepEqual(await detail(true), [])
  assert.deepEqual((await detail()).map(row => row.record_id), [shared])

  await owner()
  await share(shared, 'friends')
  await reader()
  assert.deepEqual(await detail(), [])
  await owner()
  await share(shared, 'members')
  await audience(false)
  await audience(true)
  await reader()
  assert.deepEqual(await feed(), [])
  assert.deepEqual(await detail(), [])
  await owner()
  await share(shared, 'members')
  await db.query('select public.delete_mvp_reading($1,$2,0)', [book, shared])
  await reader()
  assert.deepEqual(await feed(), [])
  assert.deepEqual(await detail(), [])

  await owner()
  await share(hidden, 'members')
  await reader()
  assert.deepEqual((await detail()).map(row => row.record_id), [hidden])
  await db.exec("reset role; delete from private.mvp_invites where email = 'alice@example.test'")
  await reader()
  assert.deepEqual(await detail(), [])
  assert.deepEqual(await feed(), [])
  await identity(guest, 'guest@example.test')
  assert.deepEqual(await detail(), [])
  assert.deepEqual(await rows("select handle from public.mvp_people('하루')"), [])
  await assert.rejects(follow('haru', true), /access_required/)
  await db.exec('reset role; set role anon')
  await assert.rejects(detail(), /permission denied/)
  await assert.rejects(feed(), /permission denied/)
})

test('account deletion cascades only to the withdrawn account and denies its old claims', async t => {
  const {db, identity, rows} = await setup(t)
  const withdrawalMigration = new URL('../supabase/migrations/202612270006_account_withdrawal.sql', import.meta.url)
  for (const file of [editMigration, feedMigration, viewerMigration, notesMigration, withdrawalMigration]) {
    await db.exec(await readFile(file, 'utf8'))
  }

  async function populate(userId, email, handle) {
    await identity(userId, email)
    await db.query('select public.create_mvp_profile($1,$1)', [handle])
    const [{id: book}] = await rows("select public.create_mvp_book('테스트 책','테스트 저자',100) as id")
    const [{id: record}] = await rows("select public.save_mvp_reading($1,$2,60,10,'',null) as id", [book, request])
    await db.query('insert into public.reading_notes(book_id,body) values ($1,$2)', [book, handle])
    await db.query('select public.mvp_set_book_audience($1,true)', [book])
    await db.query("select public.mvp_set_activity_share($1,$2,'members',true)", [book, record])
    return {book, record}
  }

  const removed = await populate(alice, 'alice@example.test', 'haru')
  const preserved = await populate(bob, 'bob@example.test', 'bora')
  await db.query("select public.mvp_set_follow('haru',true)")
  await identity(alice, 'alice@example.test')
  await db.query("select public.mvp_set_follow('bora',true)")
  await assert.rejects(db.query('delete from auth.users where id=$1', [bob]), /permission denied/)

  // Simulate the database delete performed by Supabase Auth Admin.
  await db.exec('reset role')
  await db.query('delete from auth.users where id=$1', [alice])
  assert.deepEqual(await rows('select id from auth.users where id in ($1,$2)', [alice,bob]), [{id: bob}])
  assert.deepEqual(await rows('select email from private.mvp_invites'), [{email: 'bob@example.test'}])
  assert.deepEqual(await rows('select user_id from public.profiles'), [{user_id: bob}])
  assert.deepEqual(await rows('select id, current_page from public.books'), [{id: preserved.book, current_page: 10}])
  assert.deepEqual(await rows('select id from public.reading_records'), [{id: preserved.record}])
  assert.deepEqual(await rows('select book_id, body from public.reading_notes'), [{book_id: preserved.book, body: 'bora'}])
  assert.deepEqual(await rows('select record_id from private.mvp_activity_shares'), [{record_id: preserved.record}])
  assert.deepEqual(await rows('select * from private.mvp_follows'), [])
  assert.deepEqual(await rows('select book_id from private.mvp_reading_receipts where book_id=$1', [removed.book]), [])

  await identity(alice, 'alice@example.test')
  assert.deepEqual(await rows('select public.mvp_viewer_context() as viewer'), [{viewer: {allowed: false, profile: null}}])
  assert.deepEqual(await rows('select * from public.mvp_home_feed()'), [])
  await assert.rejects(db.query("select public.create_mvp_profile('haru','하루')"), /invite_required/)

  await identity(bob, 'bob@example.test')
  assert.deepEqual(await rows('select public.mvp_has_access() as allowed'), [{allowed: true}])
  assert.deepEqual(await rows('select body from public.reading_notes'), [{body: 'bora'}])
})

test('heatmap uses Monday rows, calendar dates and the UX05 thresholds', () => {
  assert.deepEqual(heatmapDates('2028-02-28', '2028-03-01'), ['2028-02-28','2028-02-29','2028-03-01'])
  assert.deepEqual(heatmapDates('2027-01-03', '2027-01-04'), [
    null, null, null, null, null, null, '2027-01-03', '2027-01-04',
  ])
  assert.deepEqual([0, 1, 899, 900, 1799, 1800, 3599, 3600].map(s => readingLevel(s, 0)), [0,1,1,2,2,3,3,4])
  assert.equal(readingLevel(0, 1), 1)
})

test('reading reminders follow Seoul weekdays and time, deduplicate and protect the inbox', async t => {
  const {db, identity, rows} = await setup(t)
  const withdrawal = new URL('../supabase/migrations/202612270006_account_withdrawal.sql', import.meta.url)
  const reminders = new URL('../supabase/migrations/202612270010_reading_reminders.sql', import.meta.url)
  for (const file of [withdrawal, reminders]) await db.exec(await readFile(file, 'utf8'))

  const owner = () => identity(alice, 'alice@example.test')
  const reader = () => identity(bob, 'bob@example.test')
  const settings = () => rows('select enabled, weekdays, reminder_time::text from public.mvp_reminder_settings()')
  const inbox = () => rows('select reminder_day::text, read_at is not null as read from public.mvp_notification_inbox(0)')
  const unread = async () => (await rows('select public.mvp_notification_unread() as count'))[0].count
  const mark = day => rows('select public.mvp_read_reminders($1) as changed', [day])
  const configure = (on, days, time) =>
    db.query('select public.mvp_save_reminder_settings($1,$2,$3)', [on, days, time])
  const tryAt = async (uid, email, when, running) => {
    // The SQL editor role can control the test clock. App callers use only the wrapper.
    await db.exec('reset role')
    await db.query("select set_config('request.jwt.claims',$1,false)", [JSON.stringify({sub:uid,email})])
    await db.query('select private.mvp_check_reminder($1,$2)', [when,running])
    await identity(uid, email)
  }
  const tick = (when, running = false) => tryAt(alice, 'alice@example.test', when, running)

  await owner()
  assert.deepEqual(await settings(), [])
  await db.query("select public.create_mvp_profile('haru','하루')")
  assert.deepEqual(await settings(), [{enabled:true, weekdays:[1,2,3,4,5,6,7], reminder_time:'21:00:00'}])
  await assert.rejects(configure(true, [], '18:30'), /check constraint/)
  await assert.rejects(configure(true, [8], '18:30'), /check constraint/)
  await assert.rejects(db.query("select private.mvp_check_reminder('2027-01-04 12:00Z',false)"), /permission denied/)

  await tick('2027-01-04 11:59:59Z')
  await tick('2027-01-04 12:00:00Z', true)
  assert.deepEqual(await inbox(), [])
  await tick('2027-01-04 12:00:00Z')
  await tick('2027-01-04 14:59:59Z')
  assert.deepEqual(await inbox(), [{reminder_day:'2027-01-04', read:false}])
  assert.equal(await unread(), 1)
  await configure(true, [2], '18:30')
  await tick('2027-01-05 09:29:59Z')
  await tick('2027-01-06 09:30:00Z')
  assert.equal(await unread(), 1)
  await tick('2027-01-05 09:30:00Z')
  assert.equal(await unread(), 2)
  await configure(false, [], '00:00')
  await tick('2027-01-07 12:00:00Z')
  assert.equal(await unread(), 2)

  await reader()
  await db.query("select public.create_mvp_profile('bora','보라')")
  assert.deepEqual(await inbox(), [])
  assert.deepEqual(await mark('2027-01-04'), [{changed:false}])
  assert.equal((await settings())[0].reminder_time, '21:00:00')
  const [{id: book}] = await rows("select public.create_mvp_book('알림 확인','저자',100) as id")
  await db.query("select public.save_mvp_reading($1,$2,60,12,'')", [book,request])
  // With a record already stored on the current Seoul date, a due schedule stays empty.
  await configure(true, [1,2,3,4,5,6,7], '00:00')
  assert.deepEqual(await rows('select public.mvp_check_reminder(false) as count'), [{count:0}])
  assert.deepEqual(await inbox(), [])

  await owner()
  assert.deepEqual(await mark('2027-01-04'), [{changed:true}])
  assert.equal(await unread(), 1)
  await mark(null)
  assert.equal(await unread(), 0)
  assert.deepEqual(await inbox(), [{reminder_day:'2027-01-05',read:true},{reminder_day:'2027-01-04',read:true}])

  await configure(true, [1,2,3,4,5,6,7], '00:00')
  const [{today}] = await rows("select (now() at time zone 'Asia/Seoul')::date::text as today")
  const [{count}] = await rows('select public.mvp_check_reminder(false) as count')
  assert.equal(count, today === '2027-01-04' || today === '2027-01-05' ? 0 : 1)
  assert.deepEqual(await rows('select public.mvp_check_reminder(false) as count'), [{count}])

  await identity(guest, 'guest@example.test')
  assert.deepEqual(await inbox(), [])
  await assert.rejects(configure(true, [1], '21:00'), /access_required/)
  await db.exec('reset role; set role anon')
  await assert.rejects(inbox(), /permission denied/)

  await db.exec('reset role')
  await db.query('delete from auth.users where id=$1', [alice])
  assert.deepEqual(await rows('select user_id from private.mvp_reminder_preferences'), [{user_id:bob}])
  assert.deepEqual(await rows('select user_id from private.mvp_reading_reminders'), [])
})

test('reading streaks share the heatmap days and recalculate after dates move or disappear', async t => {
  const {db, identity, rows} = await setup(t)
  for (const file of [
    editMigration,
    new URL('../supabase/migrations/202612270007_reading_statistics.sql', import.meta.url),
    new URL('../supabase/migrations/202612270011_reading_streaks.sql', import.meta.url),
  ]) await db.exec(await readFile(file, 'utf8'))

  const days = (await rows(`
    select ((now() at time zone 'Asia/Seoul')::date - offset_day)::text as day
    from generate_series(0,4) as offset_day order by offset_day
  `)).map(row => row.day)
  const [today, yesterday, twoDaysAgo, threeDaysAgo, fourDaysAgo] = days

  await identity(alice, 'alice@example.test')
  await db.query("select public.create_mvp_profile('haru','하루')")
  const [{id: book}] = await rows("select public.create_mvp_book('연속 독서 검증','저자',100) as id")
  const save = async key => (await rows(
    "select public.save_mvp_reading($1,$2,60,null,'',null) as id", [book,key],
  ))[0].id
  const edit = (record, version, day) => db.query(
    "select public.edit_mvp_reading($1,$2,$3,$4,60,null,false,'')", [book,record,version,day],
  )
  async function check(expected, visibleDays) {
    const [{view}] = await rows('select public.mvp_statistics_view($1,$2,$3,$2) as view',
      [twoDaysAgo,today,fourDaysAgo])
    assert.deepEqual(view.streaks, expected)
    assert.deepEqual(view.heatmap.filter(row => readingLevel(Number(row.seconds), Number(row.pages)) > 0)
      .map(row => row.read_on), visibleDays)
  }

  await check({current_days:0,longest_days:0,period_longest_days:0}, [])
  await edit(await save(request), 0, fourDaysAgo)
  const moved = await save(nextRequest)
  await edit(moved, 0, threeDaysAgo)
  await check({current_days:0,longest_days:2,period_longest_days:0}, [fourDaysAgo,threeDaysAgo])
  const removed = await save(finalRequest)
  await edit(removed, 0, yesterday)
  await check({current_days:1,longest_days:2,period_longest_days:1}, [fourDaysAgo,threeDaysAgo,yesterday])
  await edit(moved, 1, twoDaysAgo)
  await check({current_days:2,longest_days:2,period_longest_days:2}, [fourDaysAgo,twoDaysAgo,yesterday])
  await save(correctionRequest)
  await check({current_days:3,longest_days:3,period_longest_days:3}, [fourDaysAgo,twoDaysAgo,yesterday,today])
  await db.query('select public.delete_mvp_reading($1,$2,1)', [book,removed])
  await check({current_days:1,longest_days:1,period_longest_days:1}, [fourDaysAgo,twoDaysAgo,today])

  await identity(bob, 'bob@example.test')
  await check({current_days:0,longest_days:0,period_longest_days:0}, [])
})

test('day navigation keeps the selected date in the heatmap across month boundaries', () => {
  const today = '2027-01-02'
  assert.equal(heatmapEnd('2026-11-30', '2026-12-01', today), '2026-12-31')
  assert.equal(heatmapEnd('2026-12-31', '2027-01-01', today), today)
  assert.equal(heatmapEnd(today, '2024-02-01', today), '2024-02-29')
  assert.equal(heatmapEnd(today, '2026-12-31', today), today)
})
