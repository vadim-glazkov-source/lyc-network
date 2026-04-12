export type UserRole = 'student' | 'teacher' | 'admin'

export type LoginInput = {
  email: string
  password: string
}

export type RegisterInput = {
  firstName: string
  lastName: string
  email: string
  password: string
  confirmPassword: string
  role: 'student' | 'teacher'
}

export type AuthUser = {
  id: string
  firstName: string
  lastName: string
  email: string
  role: UserRole
}