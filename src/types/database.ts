export type UserRole = 'admin' | 'teacher'

export type Profile = {
  id: string
  role: UserRole
  school_id: string
  full_name: string
  created_at: string
}

type Table<Row, Insert, Update = Partial<Insert>> = {
  Row: Row
  Insert: Insert
  Update: Update
  Relationships: []
}

export type Database = {
  public: {
    Tables: {
      schools: Table<
        {
          id: string
          school_name: string
          email: string
          school_type: string
          location: string
          timings: string | null
          created_by: string
          created_at: string
        },
        {
          school_name: string
          email: string
          school_type: string
          location: string
          timings?: string | null
          created_by: string
        }
      >
      profiles: Table<
        Profile,
        {
          id: string
          role: UserRole
          school_id: string
          full_name: string
        }
      >
      teachers: Table<
        {
          id: string
          profile_id: string
          school_id: string
          name: string
          email: string
          speciality: string | null
          created_at: string
        },
        {
          profile_id: string
          school_id: string
          name: string
          email: string
          speciality?: string | null
        }
      >
      classes: Table<
        {
          id: string
          school_id: string
          grade: string
          section: string | null
          student_count: number
          teacher_id: string | null
          lesson_duration: number
          created_at: string
        },
        {
          school_id: string
          grade: string
          section?: string | null
          student_count: number
          teacher_id?: string | null
          lesson_duration?: number
        }
      >
      curriculum_topics: Table<
        {
          id: string
          grade_band: 'KG-2' | '3-5' | '6-8' | '9-10'
          competency: string
          topic: string
          learning_objectives: string[]
          sequence_number: number
        },
        {
          grade_band: 'KG-2' | '3-5' | '6-8' | '9-10'
          competency: string
          topic: string
          learning_objectives: string[]
          sequence_number: number
        }
      >
      lesson_plans: Table<
        {
          id: string
          school_id: string
          teacher_id: string
          class_id: string
          topic_id: string
          lesson_title: string
          lesson_content: Record<string, unknown>
          duration: number
          status: 'draft' | 'approved' | 'completed'
          created_at: string
        },
        {
          school_id: string
          teacher_id: string
          class_id: string
          topic_id: string
          lesson_title: string
          lesson_content: Record<string, unknown>
          duration: number
          status?: 'draft' | 'approved' | 'completed'
        }
      >
      lesson_records: Table<
        {
          id: string
          lesson_plan_id: string
          school_id: string
          teacher_id: string
          class_id: string
          completion_status: string
          completed_at: string
        },
        {
          lesson_plan_id: string
          school_id: string
          teacher_id: string
          class_id: string
          completion_status?: string
        }
      >
    }
    Views: Record<string, never>
    Functions: {
      current_school_id: { Args: Record<string, never>; Returns: string | null }
      current_role_name: { Args: Record<string, never>; Returns: string | null }
      current_teacher_id: { Args: Record<string, never>; Returns: string | null }
      assign_class_teacher: {
        Args: {
          p_school_id: string
          p_class_id: string | null
          p_teacher_id: string | null
        }
        Returns: undefined
      }
      complete_teacher_lesson: {
        Args: { p_lesson_plan_id: string }
        Returns: undefined
      }
    }
    Enums: Record<string, never>
    CompositeTypes: Record<string, never>
  }
}
