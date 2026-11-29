import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const lessonSections = [
  'Introduction',
  'Main classroom activity',
  'Discussion',
  'Reflection',
] as const

const durations = [15, 20, 30, 40, 45]
const modelTimeoutMs = 25_000
const maxModels = 2
const modelRetryDelayMs = 1_000
const sameModelRetryDelayMs = 2_000

type GenerateLessonInput = {
  topic_id: string
  class_id: string
  duration: number
}

type LessonSection = {
  name: (typeof lessonSections)[number]
  minutes: number
  instructions: string
  discussion_questions?: string[]
}

type GeneratedLesson = {
  lesson_title: string
  learning_objectives: string[]
  materials: string[]
  sections: LessonSection[]
  teacher_guidance: string
  total_minutes: number
}

type LessonContext = {
  topicTitle: string
  competency: string
  learningObjectives: string[]
  gradeBand: string
  grade: string
  speciality: string | null
  completedTopics: string[]
}

type ParseResult = {
  lesson: GeneratedLesson | null
  error: string | null
}

class GeminiAttemptError extends Error {
  constructor(
    readonly status: number | null,
    message: string,
    readonly retrySameModel = false,
    readonly waitBeforeNextModel = false,
    readonly finishReason: string | null = null,
  ) {
    super(message)
    this.name = 'GeminiAttemptError'
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function stringArray(value: unknown, allowEmpty = false): string[] | null {
  if (!Array.isArray(value)) return null
  const items = value.map((item: unknown) =>
    typeof item === 'string' ? item.trim() : '',
  )
  if (items.some((item) => !item) || (!allowEmpty && items.length === 0)) return null
  return items
}

function extractFirstJsonObject(text: string): string | null {
  const response = text.replace(/```(?:json)?/gi, '').trim()
  const start = response.indexOf('{')
  const end = response.lastIndexOf('}')
  return start >= 0 && end >= start ? response.slice(start, end + 1) : null
}

function parseLesson(text: string): ParseResult {
  const json = extractFirstJsonObject(text)
  if (!json) {
    return { lesson: null, error: 'The response did not contain a JSON object.' }
  }

  let value: unknown
  try {
    value = JSON.parse(json)
  } catch {
    return { lesson: null, error: 'The response was not valid JSON.' }
  }
  if (!isRecord(value)) {
    return { lesson: null, error: 'The response must be a JSON object.' }
  }

  const lessonTitle =
    typeof value.lesson_title === 'string' ? value.lesson_title.trim() : ''
  const learningObjectives = stringArray(value.learning_objectives)
  const materials = stringArray(value.materials, true)
  const teacherGuidance =
    typeof value.teacher_guidance === 'string' ? value.teacher_guidance.trim() : ''
  if (!lessonTitle || !learningObjectives || !materials || !teacherGuidance) {
    return { lesson: null, error: 'A required lesson field was missing or empty.' }
  }
  if (!Array.isArray(value.sections) || value.sections.length !== lessonSections.length) {
    return { lesson: null, error: 'The response must contain all four lesson sections.' }
  }
  if (!Number.isInteger(value.total_minutes) || Number(value.total_minutes) <= 0) {
    return { lesson: null, error: 'The total lesson time must be a positive whole number.' }
  }

  const sectionMap = new Map<string, LessonSection>()
  for (const rawSection of value.sections) {
    if (!isRecord(rawSection)) {
      return { lesson: null, error: 'A lesson section was not an object.' }
    }
    const rawName = typeof rawSection.name === 'string'
      ? rawSection.name.trim().toLowerCase()
      : ''
    const sectionName = lessonSections.find(
      (name) => name.toLowerCase() === rawName,
    )
    const instructions =
      typeof rawSection.instructions === 'string' ? rawSection.instructions.trim() : ''
    const minutes = rawSection.minutes
    if (
      !sectionName ||
      sectionMap.has(sectionName) ||
      !instructions ||
      !Number.isInteger(minutes) ||
      Number(minutes) <= 0
    ) {
      return { lesson: null, error: 'A lesson section has an invalid name, duration, or instruction.' }
    }

    const hasDiscussionQuestions = Object.prototype.hasOwnProperty.call(
      rawSection,
      'discussion_questions',
    )
    if (sectionName === 'Discussion') {
      const questions = stringArray(rawSection.discussion_questions)
      if (!hasDiscussionQuestions || !questions) {
        return { lesson: null, error: 'The discussion section needs discussion questions.' }
      }
      sectionMap.set(sectionName, {
        name: sectionName,
        minutes: Number(minutes),
        instructions,
        discussion_questions: questions,
      })
    } else {
      if (hasDiscussionQuestions) {
        return { lesson: null, error: 'Discussion questions may only appear in the discussion section.' }
      }
      sectionMap.set(sectionName, {
        name: sectionName,
        minutes: Number(minutes),
        instructions,
      })
    }
  }

  const orderedSections: LessonSection[] = []
  for (const name of lessonSections) {
    const section = sectionMap.get(name)
    if (!section) {
      return { lesson: null, error: 'A required lesson section was missing.' }
    }
    orderedSections.push(section)
  }

  return {
    lesson: {
      lesson_title: lessonTitle,
      learning_objectives: learningObjectives,
      materials,
      sections: orderedSections,
      teacher_guidance: teacherGuidance,
      total_minutes: Number(value.total_minutes),
    },
    error: null,
  }
}

function validateDuration(lesson: GeneratedLesson, duration: number): string | null {
  const sectionMinutes = lesson.sections.reduce((total, section) => total + section.minutes, 0)
  if (sectionMinutes !== duration) {
    return `Section durations total ${sectionMinutes} minutes instead of ${duration}.`
  }
  if (lesson.total_minutes !== duration) {
    return `The lesson total is ${lesson.total_minutes} minutes instead of ${duration}.`
  }
  return null
}

function repairDuration(
  lesson: GeneratedLesson,
  duration: number,
): GeneratedLesson | null {
  const sectionMinutes = lesson.sections.reduce((total, section) => total + section.minutes, 0)
  const lastSection = lesson.sections[lesson.sections.length - 1]
  const adjustedLastMinutes = lastSection.minutes + duration - sectionMinutes
  if (adjustedLastMinutes <= 0) return null

  return {
    ...lesson,
    sections: lesson.sections.map((section, index) =>
      index === lesson.sections.length - 1
        ? { ...section, minutes: adjustedLastMinutes }
        : section,
    ),
    total_minutes: duration,
  }
}

function buildTemplateLesson(
  context: LessonContext,
  duration: number,
): GeneratedLesson {
  const introductionMinutes = Math.round(duration * 0.15)
  const activityMinutes = Math.round(duration * 0.4)
  const discussionMinutes = Math.round(duration * 0.3)
  const reflectionMinutes =
    duration - introductionMinutes - activityMinutes - discussionMinutes
  const earlyGrades = context.gradeBand === 'KG-2' || context.gradeBand === '3-5'
  const focusObjective = context.learningObjectives[0]
    ?? `Practice skills related to ${context.topicTitle}.`
  const discussionQuestions = earlyGrades
    ? [
      'What did Sam do in the story?',
      'How might Sam feel?',
      'What could Sam try next?',
    ]
    : [
      `Which choice helped Sam practice ${context.topicTitle}?`,
      'What other choice could Sam make?',
      'How could that choice affect others in the story?',
    ]

  return {
    lesson_title: `${context.topicTitle}: classroom starter`,
    learning_objectives: context.learningObjectives.length > 0
      ? context.learningObjectives
      : [focusObjective],
    materials: ['Chart paper', 'Markers', 'Story card'],
    sections: [
      {
        name: 'Introduction',
        minutes: introductionMinutes,
        instructions: `Tell a short, fictional story about Sam and ${context.topicTitle}. Name the lesson idea in simple words. Ask students to notice what Sam does.`,
      },
      {
        name: 'Main classroom activity',
        minutes: activityMinutes,
        instructions: `Play a simple activity using a story card about ${context.topicTitle}. Let students practice one learning objective together. Use a short role-play with fictional characters only.`,
      },
      {
        name: 'Discussion',
        minutes: discussionMinutes,
        instructions: `Talk about Sam's choices in the story. Ask the three questions below. Keep all examples fictional.`,
        discussion_questions: discussionQuestions,
      },
      {
        name: 'Reflection',
        minutes: reflectionMinutes,
        instructions: `Ask students to draw or name one idea from the lesson. Let students pass if they do not want to share. Connect the reflection to this objective: ${focusObjective}`,
      },
    ],
    teacher_guidance: `This starter lesson is for ${context.gradeBand} learners in ${context.grade}. Keep examples fictional and connected to ${context.topicTitle}. Use the learning objectives to guide the activity, and never ask students to share personal experiences.`,
    total_minutes: duration,
  }
}

function gradeBandFor(grade: string): string | null {
  const normalized = grade.trim().toUpperCase().replace(/^GRADE\s*/, '')
  if (normalized === 'KG' || normalized === '1' || normalized === '2') return 'KG-2'
  if (normalized === '3' || normalized === '4' || normalized === '5') return '3-5'
  if (normalized === '6' || normalized === '7' || normalized === '8') return '6-8'
  if (normalized === '9' || normalized === '10') return '9-10'
  return null
}

function lessonPrompt(
  context: LessonContext,
  duration: number,
  shorter = false,
): string {
  const completedTopics = context.completedTopics.length > 0
    ? context.completedTopics.map((topic) => `- ${topic}`).join('\n')
    : '- None recorded'
  const jsonShape = `{
  "lesson_title": "string",
  "learning_objectives": ["string"],
  "materials": ["string"],
  "sections": [
    { "name": "Introduction", "minutes": 1, "instructions": "string" },
    { "name": "Main classroom activity", "minutes": 1, "instructions": "string" },
    { "name": "Discussion", "minutes": 1, "instructions": "string", "discussion_questions": ["string", "string", "string"] },
    { "name": "Reflection", "minutes": ${duration - 3}, "instructions": "string" }
  ],
  "teacher_guidance": "string",
  "total_minutes": ${duration}
}`

  if (shorter) {
    return `Create a short emotional-intelligence lesson using only this topic and these objectives:
Topic: ${context.topicTitle}
Competency: ${context.competency}
Grade band and class grade: ${context.gradeBand}, ${context.grade}
Teacher speciality may only flavour examples: ${context.speciality || 'Not specified'}
Objectives: ${context.learningObjectives.join('; ')}
Avoid these completed topics as lesson content: ${context.completedTopics.join('; ') || 'None'}

Use simple, age-appropriate language. KG and early grades need very short, play- and story-based activities. Use fictional characters only; do not diagnose or ask for sensitive personal disclosures. Include exactly four sections in order: Introduction, Main classroom activity, Discussion, Reflection. Write 2 to 3 short sentences in each section's instructions. Include discussion_questions only for Discussion. Section minutes must sum EXACTLY to ${duration}; total_minutes must equal ${duration}.

Required JSON shape, with no additional keys:
${jsonShape}
Return ONLY valid JSON, no markdown, no commentary.`
  }

  return `Create one practical emotional-intelligence lesson using only the supplied topic and learning objectives as the source of truth.

TOPIC
Title: ${context.topicTitle}
Competency: ${context.competency}
Grade band: ${context.gradeBand}
Class grade: ${context.grade}
Teacher speciality (may only flavour examples): ${context.speciality || 'Not specified'}
Learning objectives:
${context.learningObjectives.map((objective) => `- ${objective}`).join('\n')}

Previously completed topics for this class (avoid repeating these topics; do not use them as a source of lesson content):
${completedTopics}

Requirements:
- Use simple, age-appropriate language and scenarios for ${context.grade}. KG and early grades need very simple, short sentences and play- and story-based activities.
- Use fictional characters only. Do not diagnose or ask students to disclose sensitive personal experiences.
- The teacher speciality may only flavour classroom examples; it must not change the topic or objectives.
- Include exactly four ordered sections named Introduction, Main classroom activity, Discussion, and Reflection.
- Write 3 to 5 short sentences in the instructions for each section.
- Include discussion_questions only for the Discussion section.
- Section minutes must sum EXACTLY to ${duration}; total_minutes must also be ${duration}.
- Return this exact JSON shape, with no additional keys:
${jsonShape}
- Replace example values with lesson content. Use positive whole numbers for section minutes.
- Return ONLY valid JSON, no markdown, no commentary.`
}

function tokenCounts(value: unknown): Record<string, number> {
  if (!isRecord(value)) return {}
  const counts: Record<string, number> = {}
  for (const [key, count] of Object.entries(value)) {
    if (/TokenCount$/i.test(key) && typeof count === 'number') {
      counts[key] = count
    }
  }
  return counts
}

function candidateResponse(value: unknown): {
  text: string | null
  finishReason: string
  usageMetadata: Record<string, number>
} {
  const usage = isRecord(value) ? tokenCounts(value.usageMetadata) : {}
  if (!isRecord(value) || !Array.isArray(value.candidates)) {
    return { text: null, finishReason: 'UNKNOWN', usageMetadata: usage }
  }
  const firstCandidate = value.candidates[0]
  if (!isRecord(firstCandidate)) {
    return { text: null, finishReason: 'UNKNOWN', usageMetadata: usage }
  }
  const finishReason =
    typeof firstCandidate.finishReason === 'string'
      ? firstCandidate.finishReason
      : 'UNKNOWN'
  if (!isRecord(firstCandidate.content) || !Array.isArray(firstCandidate.content.parts)) {
    return { text: null, finishReason, usageMetadata: usage }
  }
  const texts = firstCandidate.content.parts.flatMap((part: unknown) =>
    isRecord(part) &&
      part.thought !== true &&
      typeof part.text === 'string'
      ? [part.text]
      : [],
  )
  return {
    text: texts.length > 0 ? texts.join('') : null,
    finishReason,
    usageMetadata: usage,
  }
}

type GeminiTextResponse = {
  text: string | null
  status: number
  finishReason: string
  usageMetadata: Record<string, number>
  elapsedMs: number
}

type LessonGenerationResult = {
  lesson: GeneratedLesson
  source: 'ai' | 'template'
  model: string | null
}

function configuredModels(
  primaryValue: string | undefined,
  fallbackValue: string | undefined,
): string[] {
  const primary = primaryValue?.trim() || 'gemini-4-hydrogen'
  const fallbacks = fallbackValue?.split(',').map((model) => model.trim()) ?? []
  return [...new Set([primary, ...fallbacks.filter(Boolean)])].slice(0, maxModels)
}

async function readGoogleErrorMessage(
  response: Response,
  apiKey: string,
  prompt: string,
  signal: AbortSignal,
): Promise<{ message: string; timedOut: boolean }> {
  try {
    const body: unknown = await response.json()
    const providerError = isRecord(body) && isRecord(body.error) ? body.error : null
    const providerMessage =
      providerError && typeof providerError.message === 'string'
        ? providerError.message.trim()
        : ''
    if (providerMessage) {
      if (prompt && providerMessage.includes(prompt)) {
        return { message: 'Google rejected the generation request.', timedOut: signal.aborted }
      }
      const safeMessage = apiKey
        ? providerMessage.split(apiKey).join('[redacted]')
        : providerMessage
      return {
        message: safeMessage.slice(0, 200),
        timedOut: signal.aborted,
      }
    }
  } catch {
    if (signal.aborted) {
      return { message: 'Request timed out after 25 seconds.', timedOut: true }
    }
  }
  return {
    message: `Google returned HTTP ${response.status}.`,
    timedOut: signal.aborted,
  }
}

async function requestGemini(
  apiKey: string,
  model: string,
  prompt: string,
): Promise<GeminiTextResponse> {
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), modelTimeoutMs)
  const startedAt = Date.now()

  try {
    let response: Response
    try {
      response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': apiKey,
          },
          body: JSON.stringify({
            contents: [{ role: 'user', parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0.7, maxOutputTokens: 8192 },
          }),
          signal: controller.signal,
        },
      )
    } catch {
      const timedOut = controller.signal.aborted
      throw new GeminiAttemptError(
        null,
        timedOut ? 'Request timed out after 25 seconds.' : 'Network request failed.',
        timedOut,
      )
    }

    if (!response.ok) {
      const failure = await readGoogleErrorMessage(
        response,
        apiKey,
        prompt,
        controller.signal,
      )
      const waitBeforeRetry =
        failure.timedOut ||
        response.status === 429 ||
        response.status === 503
      throw new GeminiAttemptError(
        response.status,
        failure.message,
        waitBeforeRetry,
        response.status === 500,
      )
    }

    let responseBody: unknown
    try {
      responseBody = await response.json()
    } catch {
      const timedOut = controller.signal.aborted
      throw new GeminiAttemptError(
        response.status,
        timedOut ? 'Request timed out after 25 seconds.' : 'Invalid JSON response.',
        true,
        false,
        null,
      )
    }

    return {
      ...candidateResponse(responseBody),
      status: response.status,
      elapsedMs: Date.now() - startedAt,
    }
  } finally {
    clearTimeout(timeoutId)
  }
}

function waitBeforeNextModel(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, modelRetryDelayMs))
}

function waitBeforeSameModelRetry(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, sameModelRetryDelayMs))
}

async function generateLesson(
  apiKey: string | undefined,
  models: string[],
  context: LessonContext,
  duration: number,
): Promise<LessonGenerationResult> {
  if (apiKey) {
    for (const [modelIndex, model] of models.entries()) {
      let shorterPrompt = false
      for (let attempt = 0; attempt < 2; attempt += 1) {
        try {
          const response = await requestGemini(
            apiKey,
            model,
            lessonPrompt(context, duration, shorterPrompt),
          )
          console.log('Gemini model response', {
            model,
            finishReason: response.finishReason,
            usageMetadata: response.usageMetadata,
            elapsedMs: response.elapsedMs,
          })

          if (response.finishReason.toUpperCase() === 'MAX_TOKENS') {
            console.error('Gemini model response failed', {
              model,
              status: response.status,
              reason: 'invalid JSON',
              finishReason: response.finishReason,
            })
            if (attempt === 0) {
              await waitBeforeSameModelRetry()
              shorterPrompt = true
              continue
            }
            break
          }

          const parsed = parseLesson(response.text ?? '')
          if (!parsed.lesson) {
            console.error('Gemini model response failed', {
              model,
              status: response.status,
              reason: 'invalid JSON',
              finishReason: response.finishReason,
            })
            if (attempt === 0) {
              await waitBeforeSameModelRetry()
              shorterPrompt = true
              continue
            }
            break
          }

          const lesson = repairDuration(parsed.lesson, duration)
          if (!lesson || validateDuration(lesson, duration)) {
            console.error('Gemini model response failed', {
              model,
              status: response.status,
              reason: 'Section minutes could not be adjusted to the requested duration.',
              finishReason: response.finishReason,
            })
            break
          }
          return { lesson, source: 'ai', model }
        } catch (error) {
          const failure = error instanceof GeminiAttemptError
            ? error
            : new GeminiAttemptError(null, 'Unexpected model request failure.')
          const reason = failure.status === null
            ? failure.message.slice(0, 200)
            : `HTTP ${failure.status}: ${failure.message.slice(0, 200)}`
          console.error('Gemini model request failed', {
            model,
            status: failure.status,
            reason,
            finishReason: failure.finishReason ?? 'UNKNOWN',
          })

          if (attempt === 0 && failure.retrySameModel) {
            await waitBeforeSameModelRetry()
            shorterPrompt = failure.message.toLowerCase().includes('invalid json') ||
              failure.finishReason?.toUpperCase() === 'MAX_TOKENS'
            continue
          }
          if (
            failure.waitBeforeNextModel &&
            modelIndex < models.length - 1
          ) {
            await waitBeforeNextModel()
          }
          break
        }
      }
    }
  } else {
    console.error('Gemini model attempt failed', {
      model: models[0] ?? 'none',
      status: null,
      message: 'GEMINI_API_KEY is not configured.',
    })
  }

  return {
    lesson: buildTemplateLesson(context, duration),
    source: 'template',
    model: null,
  }
}

function jsonResponse(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

function isGenerateLessonInput(value: unknown): value is GenerateLessonInput {
  if (!isRecord(value)) return false
  return (
    typeof value.topic_id === 'string' &&
    value.topic_id.trim().length > 0 &&
    typeof value.class_id === 'string' &&
    value.class_id.trim().length > 0 &&
    typeof value.duration === 'number' &&
    Number.isInteger(value.duration) &&
    durations.includes(value.duration)
  )
}

async function handleRequest(request: Request): Promise<Response> {
  if (request.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }
  if (request.method !== 'POST') {
    return jsonResponse({ error: 'Use POST to prepare a lesson.' }, 405)
  }

  const accessToken = request.headers
    .get('Authorization')
    ?.match(/^Bearer\s+(.+)$/i)?.[1]
  if (!accessToken) {
    return jsonResponse({ error: 'Sign in with your teacher account to continue.' }, 401)
  }

  let input: unknown
  try {
    input = await request.json()
  } catch {
    return jsonResponse({ error: 'The request body must be valid JSON.' }, 400)
  }
  if (!isGenerateLessonInput(input)) {
    return jsonResponse({
      error: 'Choose a class and curriculum topic, and select a lesson length of 15, 20, 30, 40, or 45 minutes.',
    }, 400)
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY')
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  const geminiApiKey = Deno.env.get('GEMINI_API_KEY')
  const models = configuredModels(
    Deno.env.get('GEMINI_MODEL'),
    Deno.env.get('GEMINI_FALLBACK_MODELS'),
  )
  if (!supabaseUrl || !anonKey || !serviceRoleKey) {
    return jsonResponse({ error: 'The lesson service is not configured.' }, 500)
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

  const { data: profile, error: profileError } = await adminClient
    .from('profiles')
    .select('id,school_id,role')
    .eq('id', authData.user.id)
    .maybeSingle()
  if (profileError) {
    return jsonResponse({ error: 'Could not verify your teacher account.' }, 500)
  }
  if (!profile || profile.role !== 'teacher') {
    return jsonResponse({ error: 'Only teachers can generate a lesson.' }, 403)
  }

  const { data: teacher, error: teacherError } = await adminClient
    .from('teachers')
    .select('id,speciality')
    .eq('profile_id', profile.id)
    .eq('school_id', profile.school_id)
    .maybeSingle()
  if (teacherError) {
    return jsonResponse({ error: 'Could not verify your teacher profile.' }, 500)
  }
  if (!teacher) {
    return jsonResponse({ error: 'Your teacher profile is not available. Ask your administrator for help.' }, 403)
  }

  const [classResult, topicResult, completedPlansResult] = await Promise.all([
    adminClient
      .from('classes')
      .select('id,grade,school_id,teacher_id')
      .eq('id', input.class_id)
      .eq('school_id', profile.school_id)
      .eq('teacher_id', teacher.id)
      .maybeSingle(),
    adminClient
      .from('curriculum_topics')
      .select('id,topic,competency,learning_objectives,grade_band')
      .eq('id', input.topic_id)
      .maybeSingle(),
    adminClient
      .from('lesson_plans')
      .select('topic_id')
      .eq('class_id', input.class_id)
      .eq('teacher_id', teacher.id)
      .eq('status', 'completed'),
  ])
  if (classResult.error || topicResult.error || completedPlansResult.error) {
    return jsonResponse({ error: 'Could not load the class curriculum for this lesson.' }, 500)
  }
  if (!classResult.data) {
    return jsonResponse({ error: 'You can only generate lessons for a class assigned to you.' }, 403)
  }
  if (!topicResult.data) {
    return jsonResponse({ error: 'That curriculum topic could not be found.' }, 404)
  }

  const classBand = gradeBandFor(classResult.data.grade)
  if (!classBand || topicResult.data.grade_band !== classBand) {
    return jsonResponse({ error: 'Choose a topic from the assigned class’s grade band.' }, 400)
  }

  const completedTopicIds = [...new Set(
    completedPlansResult.data.map((lesson) => lesson.topic_id),
  )]
  let completedTopics: string[] = []
  if (completedTopicIds.length > 0) {
    const { data: completedTopicRows, error: completedTopicsError } = await adminClient
      .from('curriculum_topics')
      .select('topic')
      .in('id', completedTopicIds)
    if (completedTopicsError) {
      return jsonResponse({ error: 'Could not load completed curriculum topics.' }, 500)
    }
    completedTopics = completedTopicRows.map((completedTopic) => completedTopic.topic)
  }

  const context: LessonContext = {
    topicTitle: topicResult.data.topic,
    competency: topicResult.data.competency,
    learningObjectives: topicResult.data.learning_objectives,
    gradeBand: topicResult.data.grade_band,
    grade: classResult.data.grade,
    speciality: teacher.speciality,
    completedTopics,
  }
  const generationStartedAt = Date.now()
  const result = await generateLesson(
    geminiApiKey,
    models,
    context,
    input.duration,
  )
  console.log('Lesson generation completed', {
    model: result.model ?? 'template',
    source: result.source,
    durationMs: Date.now() - generationStartedAt,
  })
  return jsonResponse({ lesson: result.lesson, source: result.source })
}

Deno.serve((request: Request) =>
  handleRequest(request).catch(() =>
    jsonResponse({
      error: 'The lesson could not be prepared. Please try again.',
    }, 500),
  ),
)
