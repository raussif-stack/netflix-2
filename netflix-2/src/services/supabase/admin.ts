import { supabase } from '@/services/supabase/client'
type Table = 'series' | 'seasons' | 'episodes'
function db() {
  if (!supabase) throw new Error('Supabase não configurado.')
  return supabase
}
export async function saveRecord(table: Table, record: Record<string, unknown>) {
  const featured = table === 'series' && record.featured === true
  const payload = featured ? { ...record, featured: false } : record
  const { error } = await db().from(table).upsert(payload)
  if (error) throw new Error(error.message)
  if (featured) {
    const result = await db().rpc('set_featured_series', { target_id: record.id })
    if (result.error) throw new Error(result.error.message)
  }
}
export async function deleteSeries(id: string) {
  await deleteRecord('series', id)
}
export async function deleteRecord(table: Table, id: string) {
  const { error } = await db().from(table).delete().eq('id', id)
  if (error) throw new Error(error.message)
}
