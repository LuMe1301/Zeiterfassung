import { createClient } from 'npm:@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

interface EmployeeData {
  employee_id: string;
  full_name: string;
  email: string;
  workplace: string;
  department: string;
  position: string;
  daily_hours: number;
  hourly_rate: number;
  start_date: string | null;
  end_date: string | null;
  password_hash: string;
  is_active: boolean;
}

Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    // Create Supabase client with service role key
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false
        }
      }
    )

    const { employees } = await req.json()

    if (!employees || !Array.isArray(employees)) {
      return new Response(
        JSON.stringify({ error: 'Invalid employees data' }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    console.log('🔍 DEBUG: First few CSV rows:', employees.slice(0, 3));
    console.log('🔍 DEBUG: Valid rows count:', employees.length);

    const results = {
      total: employees.length,
      success: 0,
      newEmployees: 0,
      existingEmployees: 0,
      errors: [] as string[]
    }

    for (const [index, employeeData] of employees.entries()) {
      try {
        console.log(`🔍 EDGE FUNCTION ${index + 1}: ${employeeData.full_name} → daily_hours = ${employeeData.daily_hours}`);

        // BRUTAL CHECK: Verify daily_hours value before insert
        console.log(`🔥 BEFORE INSERT: ${employeeData.full_name} → daily_hours = ${employeeData.daily_hours} (type: ${typeof employeeData.daily_hours})`);

        // Generate unique employee_id by checking for existing IDs
        let uniqueEmployeeId = employeeData.employee_id;
        let counter = 1;
        
        while (true) {
          const { data: existingId, error: idCheckError } = await supabaseAdmin
            .from('employees')
            .select('id')
            .eq('employee_id', uniqueEmployeeId)
            .limit(1)

          if (idCheckError) {
            results.errors.push(`Zeile ${index + 2}: Fehler beim Prüfen der Employee-ID: ${idCheckError.message}`)
            break
          }

          if (!existingId || existingId.length === 0) {
            // ID is unique, use it
            employeeData.employee_id = uniqueEmployeeId
            break
          }

          // ID exists, try with counter
          counter++
          uniqueEmployeeId = `${employeeData.employee_id}${counter}`
        }

        // Check if employee already exists
        const { data: existingEmployee, error: checkError } = await supabaseAdmin
          .from('employees')
          .select('id, full_name, employee_id')
          .eq('full_name', employeeData.full_name)
          .eq('department', employeeData.department)
          .limit(1)

        if (checkError) {
          results.errors.push(`Zeile ${index + 2}: Fehler beim Prüfen: ${checkError.message}`)
          continue
        }

        if (existingEmployee && existingEmployee.length > 0) {
          // UPDATE existing employee with new daily_hours
          const { error: updateError } = await supabaseAdmin
            .from('employees')
            .update({ 
              daily_hours: employeeData.daily_hours,
              updated_at: new Date().toISOString()
            })
            .eq('id', existingEmployee[0].id)

          if (updateError) {
            console.error('Update error:', updateError)
            results.errors.push(`Zeile ${index + 2}: Update-Fehler: ${updateError.message}`)
          } else {
            console.log(`✅ UPDATED: ${employeeData.full_name} → daily_hours = ${employeeData.daily_hours}`)
          }

          results.existingEmployees++
          results.success++
          continue
        }

        // Insert new employee using service role (bypasses RLS)
        console.log(`🔥 INSERTING: ${employeeData.full_name} with daily_hours = ${employeeData.daily_hours}`);
        
        const { data: insertedEmployee, error: insertError } = await supabaseAdmin
          .from('employees')
          .insert(employeeData)
          .select()
          .single()

        if (insertError) {
          console.error('Insert error:', insertError)
          results.errors.push(`Zeile ${index + 2}: ${insertError.message}`)
        } else {
          console.log(`✅ INSERTED: ${insertedEmployee.full_name} → daily_hours = ${insertedEmployee.daily_hours}`)
          results.newEmployees++
          results.success++
        }
      } catch (error) {
        results.errors.push(`Zeile ${index + 2}: ${(error as Error).message}`)
      }
    }

    return new Response(
      JSON.stringify(results),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )

  } catch (error) {
    console.error('Function error:', error)
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )
  }
})