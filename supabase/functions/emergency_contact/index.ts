
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.8'
import { corsHeaders } from '../_shared/cors.ts'

Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      { global: { headers: { Authorization: req.headers.get('Authorization')! } } }
    )

    // Get the request body
    const body = await req.json()
    const { method } = body

    if (method === 'create') {
      const { contact } = body
      
      // Insert the contact into the database
      const { data, error } = await supabaseClient
        .from('contacts')
        .insert(contact)
        .select()
        .single()
        
      if (error) throw error
      
      return new Response(
        JSON.stringify({ success: true, data }),
        {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 201,
        }
      )
    } else if (method === 'list') {
      const { society_id } = body
      
      let query = supabaseClient.from('contacts').select('*')
      
      // Filter by society_id if provided
      if (society_id) {
        query = query.eq('society_id', society_id)
      }
      
      const { data, error } = await query
      
      if (error) throw error
      
      return new Response(
        JSON.stringify({ success: true, data }),
        {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 200,
        }
      )
    } else {
      throw new Error('Invalid method')
    }
  } catch (error) {
    return new Response(
      JSON.stringify({ success: false, error: error.message }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      }
    )
  }
})
