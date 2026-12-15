import { useEffect, useState } from 'react'
import { supabase } from '..lib//supabaseClient'

function ConnectionTest() {
  const [message, setMessage] = useState('Checking connection...')

  useEffect(() => {
    async function test() {
      const { data, error } = await supabase.from('areas').select('*')
      if (error) setMessage('Error: ' + error.message)
      else if (data.length === 0) setMessage('Connected, but no areas came back (read policy missing?)')
      else setMessage('Connected! Found ' + data.length + ' areas')
    }
    test()
  }, [])

  return (
    <p style={{ background: '#fff3cd', padding: 8, borderRadius: 8 }}>{message}</p>
  )
}

export default ConnectionTest