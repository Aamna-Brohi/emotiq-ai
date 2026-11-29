import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

type CreateTeacherPayload = {
  name: string
  email: string
  temporaryPassword: string
  speciality: string
  classId: string | null
}

function jsonResponse(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Unexpected server error.'
}

function isPayload(value: unknown): value is CreateTeacherPayload {
  if (typeof value !== 'object' || value === null) return false
  const candidate = value as Record<string, unknown>
  return (
    typeof candidate.name === 'string' &&
    candidate.name.trim().length > 0 &&
    typeof candidate.email === 'string' &&
    candidate.email.includes('@') &&
    typeof candidate.temporaryPassword === 'string' &&
    candidate.temporaryPassword.length >= 8 &&
    typeof candidate.speciality === 'string' &&
    candidate.speciality.trim().length > 0 &&
    (candidate.classId === null || typeof candidate.classId === 'string')
  )
}

Deno.serve(async (request: Request) => {
  if (request.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }
  if (request.method !== 'POST') {
    return jsonResponse({ error: 'Use POST to create a teacher account.' }, 405)
  }

  const authorization = request.headers.get('Authorization')
  const accessToken = authorization?.match(/^Bearer\s+(.+)$/i)?.[1]
  if (!accessToken) return jsonResponse({ error: 'Sign in to create a teacher account.' }, 401)

  let payload: unknown
  try {
    payload = await request.json()
  } catch {
    return jsonResponse({ error: 'The request body must be valid JSON.' }, 400)
  }
  if (!isPayload(payload)) {
    return jsonResponse({
      error: 'Enter a teacher name, valid email, speciality, and a password of at least 8 characters.',
    }, 400)
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY')
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if (!supabaseUrl || !anonKey || !serviceRoleKey) {
    return jsonResponse({ error: 'The teacher account service is not configured.' }, 500)
  }

  const authClient = createClient(supabaseUrl, anonKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  })

  const { data: authData, error: authError } = await authClient.auth.getUser(accessToken)
  if (authError || !authData.user) {
    return jsonResponse({ error: 'Your session is no longer valid. Sign in again.' }, 401)
  }

  const { data: adminProfile, error: profileError } = await adminClient
    .from('profiles')
    .select('id,school_id,role')
    .eq('id', authData.user.id)
    .maybeSingle()
  if (profileError) {
    return jsonResponse({ error: 'Could not verify your school administrator account.' }, 500)
  }
  if (!adminProfile || adminProfile.role !== 'admin') {
    return jsonResponse({ error: 'Only school administrators can create teacher accounts.' }, 403)
  }

  if (payload.classId) {
    const { data: schoolClass, error: classError } = await adminClient
      .from('classes')
      .select('id')
      .eq('id', payload.classId)
      .eq('school_id', adminProfile.school_id)
      .is('teacher_id', null)
      .maybeSingle()
    if (classError) {
      return jsonResponse({ error: 'Could not verify the selected class.' }, 500)
    }
    if (!schoolClass) {
      return jsonResponse({ error: 'That class is no longer available for assignment.' }, 409)
    }
  }

  const { data: createdUser, error: createUserError } =
    await adminClient.auth.admin.createUser({
      email: payload.email.trim(),
      password: payload.temporaryPassword,
      email_confirm: true,
      user_metadata: { full_name: payload.name.trim(), role: 'teacher' },
    })
  if (createUserError || !createdUser.user) {
    return jsonResponse({ error: createUserError?.message ?? 'Could not create the teacher account.' }, 400)
  }

  const newUserId = createdUser.user.id
  try {
    const { error: insertProfileError } = await adminClient.from('profiles').insert({
      id: newUserId,
      role: 'teacher',
      school_id: adminProfile.school_id,
      full_name: payload.name.trim(),
    })
    if (insertProfileError) throw insertProfileError

    const { data: teacher, error: insertTeacherError } = await adminClient
      .from('teachers')
      .insert({
        profile_id: newUserId,
        school_id: adminProfile.school_id,
        name: payload.name.trim(),
        email: payload.email.trim(),
        speciality: payload.speciality.trim(),
      })
      .select('id')
      .single()
    if (insertTeacherError) throw insertTeacherError

    if (payload.classId) {
      const { data: assignedClass, error: assignError } = await adminClient
        .from('classes')
        .update({ teacher_id: teacher.id })
        .eq('id', payload.classId)
        .eq('school_id', adminProfile.school_id)
        .is('teacher_id', null)
        .select('id')
        .maybeSingle()
      if (assignError) throw assignError
      if (!assignedClass) throw new Error('That class was just assigned to another teacher. Choose another class.')
    }

    return jsonResponse({ teacherId: teacher.id, profileId: newUserId }, 201)
  } catch (operationError: unknown) {
    const { error: cleanupError } = await adminClient.auth.admin.deleteUser(newUserId)
    const cleanupNote = cleanupError
      ? ` The new account could not be removed automatically: ${cleanupError.message}`
      : ''
    return jsonResponse({
      error: `${errorMessage(operationError)}${cleanupNote}`,
    }, 400)
  }
})
