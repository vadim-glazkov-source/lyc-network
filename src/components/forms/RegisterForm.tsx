import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router-dom'
import { registerSchema, type RegisterSchemaType } from '../../schemas/auth.schemas'
import { registerUser } from '../../services/api/auth.api'

function RegisterForm() {
  const navigate = useNavigate()
  const [serverError, setServerError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterSchemaType>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      firstName: '',
      lastName: '',
      email: '',
      password: '',
      confirmPassword: '',
      role: 'student',
    },
  })

  const onSubmit = async (data: RegisterSchemaType) => {
    try {
      setServerError('')
      setSuccessMessage('')
      await registerUser(data)
      setSuccessMessage('Регистрация прошла успешно')
      setTimeout(() => navigate('/login'), 900)
    } catch (error) {
      if (error instanceof Error) {
        setServerError(error.message)
      } else {
        setServerError('Неизвестная ошибка')
      }
    }
  }

  return (
    <div className="card auth-card">
      <h2>Регистрация</h2>

      <form onSubmit={handleSubmit(onSubmit)} className="form">
        <div className="form-group">
          <label htmlFor="firstName">Имя</label>
          <input id="firstName" type="text" {...register('firstName')} />
          {errors.firstName && <span className="error">{errors.firstName.message}</span>}
        </div>

        <div className="form-group">
          <label htmlFor="lastName">Фамилия</label>
          <input id="lastName" type="text" {...register('lastName')} />
          {errors.lastName && <span className="error">{errors.lastName.message}</span>}
        </div>

        <div className="form-group">
          <label htmlFor="email">Email</label>
          <input id="email" type="email" {...register('email')} />
          {errors.email && <span className="error">{errors.email.message}</span>}
        </div>

        <div className="form-group">
          <label htmlFor="password">Пароль</label>
          <input id="password" type="password" {...register('password')} />
          {errors.password && <span className="error">{errors.password.message}</span>}
        </div>

        <div className="form-group">
          <label htmlFor="confirmPassword">Подтверждение пароля</label>
          <input id="confirmPassword" type="password" {...register('confirmPassword')} />
          {errors.confirmPassword && (
            <span className="error">{errors.confirmPassword.message}</span>
          )}
        </div>

        <div className="form-group">
          <label htmlFor="role">Роль</label>
          <select id="role" {...register('role')}>
            <option value="student">Ученик</option>
            <option value="teacher">Преподаватель</option>
          </select>
        </div>

        {serverError && <div className="error-box">{serverError}</div>}
        {successMessage && <div className="success-box">{successMessage}</div>}

        <button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Регистрация...' : 'Зарегистрироваться'}
        </button>
      </form>

      <p className="auth-link">
        Уже есть аккаунт? <Link to="/login">Войти</Link>
      </p>
    </div>
  )
}

export default RegisterForm