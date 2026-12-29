create table public.reading_notes (
  id uuid primary key default gen_random_uuid(),
  book_id uuid not null references public.books(id) on delete cascade,
  body text not null check (body ~ '[^[:space:]]' and char_length(body) <= 10000),
  created_at timestamptz not null default now()
);

create index reading_notes_book_created_idx
  on public.reading_notes(book_id, created_at desc, id desc);

alter table public.reading_notes enable row level security;
revoke all on public.reading_notes from public, anon, authenticated;
grant select, delete on public.reading_notes to authenticated;
grant insert (book_id, body), update (body) on public.reading_notes to authenticated;

-- Book activity visibility never grants access to a note.
create policy own_reading_notes on public.reading_notes for all to authenticated
  using ((select public.mvp_has_access()) and exists (
    select 1 from public.books
    where books.id = reading_notes.book_id and books.owner_id = (select auth.uid())
  ))
  with check ((select public.mvp_has_access()) and exists (
    select 1 from public.books
    where books.id = reading_notes.book_id and books.owner_id = (select auth.uid())
  ));
