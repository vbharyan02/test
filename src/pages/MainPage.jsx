import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import supabase from '../lib/supabase'

export default function MainPage() {
  const navigate = useNavigate()
  const [items, setItems] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)
  const [title, setTitle] = useState('')
  const [notes, setNotes] = useState('')
  const [formError, setFormError] = useState('')

  useEffect(() => { fetchItems() }, [])

  async function fetchItems() {
    setIsLoading(true)
    setError(null)
    try {
      const { data, error } = await supabase
        .from('test_items')
        .select('*')
        .order('created_at', { ascending: false })
      if (error) {
        if (error.message.includes('does not exist') || error.message.includes('schema cache') ||
            error.message.includes('relation') || error.message.includes('Could not find')) {
          setError('Something went wrong. Please try again later.')
        } else {
          setError(error.message)
        }
        return
      }
      setItems(data)
    } catch {
      setError('Connection error. Please check your internet and try again.')
    } finally {
      setIsLoading(false)
    }
  }

  async function createItem(e) {
    e.preventDefault()
    setFormError('')
    if (!title.trim()) { setFormError('Title is required'); return }
    const { data: { user } } = await supabase.auth.getUser()
    const { error } = await supabase.from('test_items').insert({
      user_id: user.id,
      title: title.trim(),
      notes: notes.trim() || null
    })
    if (error) { setFormError(error.message); return }
    setTitle('')
    setNotes('')
    fetchItems()
  }

  async function deleteItem(id) {
    const { error } = await supabase.from('test_items').delete().eq('id', id)
    if (error) { setError(error.message); return }
    setItems(prev => prev.filter(item => item.id !== id))
  }

  async function logout() {
    await supabase.auth.signOut()
    navigate('/login')
  }

  if (isLoading) return <div className="text-center py-8">Loading...</div>
  if (error) return <div className="text-red-500 text-center py-8">{error}</div>

  return (
    <div className="max-w-lg mx-auto p-4 pb-12">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">test</h1>
        <button onClick={logout} className="bg-gray-200 px-4 py-2 rounded text-sm">Logout</button>
      </div>

      <form onSubmit={createItem} className="mb-6">
        <input
          type="text"
          placeholder="Title"
          value={title}
          onChange={e => setTitle(e.target.value)}
          className="border rounded px-3 py-2 w-full mb-2"
        />
        <input
          type="text"
          placeholder="Notes (optional)"
          value={notes}
          onChange={e => setNotes(e.target.value)}
          className="border rounded px-3 py-2 w-full mb-2"
        />
        {formError && <p className="text-red-500 text-sm mb-2">{formError}</p>}
        <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded w-full">
          Add Item
        </button>
      </form>

      {items.length === 0 ? (
        <div className="text-center py-12 text-gray-500">
          No items yet. Create your first one above.
        </div>
      ) : (
        <ul>
          {items.map(item => (
            <li key={item.id} className="border rounded mb-3 p-4 flex justify-between items-start">
              <div>
                <p className="font-semibold">{item.title}</p>
                {item.notes && <p className="text-sm text-gray-500 mt-1">{item.notes}</p>}
              </div>
              <button
                onClick={() => deleteItem(item.id)}
                className="text-sm bg-red-100 text-red-600 px-3 py-1 rounded ml-4 shrink-0"
              >
                Delete
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
