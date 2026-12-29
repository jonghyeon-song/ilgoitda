import Link from 'next/link'
import {notFound} from 'next/navigation'
import {changePrivateNote} from '@/app/actions'
import {session} from '@/lib/session'
import {NoteForm} from '../note-form'
import {DeleteNote} from './delete-note'

export default async function PrivateNote({params}: {params: Promise<{id: string, noteId: string}>}) {
  const {id, noteId} = await params
  const {db} = await session()
  const uuid = /^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i
  if (!uuid.test(id) || !uuid.test(noteId)) notFound()
  const {data: note, error} = await db.from('reading_notes').select('body')
    .eq('book_id', id).eq('id', noteId).maybeSingle()
  if (error) throw new Error('노트를 불러오지 못했어요.')
  if (!note) notFound()

  return <>
    <Link className="back" href={'/books/' + id + '#notes'}>‹ 책의 독서 노트</Link>
    <section className="card">
      <h1>비공개 독서 노트</h1>
      <NoteForm body={note.body} save={changePrivateNote.bind(null, id, noteId, 'save')}/>
      <DeleteNote remove={changePrivateNote.bind(null, id, noteId, 'delete')}/>
    </section>
  </>
}
