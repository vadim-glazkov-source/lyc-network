import type { LoginInput, RegisterInput } from '../../types/auth'

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

export const login = async (data: LoginInput) => {
  await wait(400)

  if (data.email === 'test@test.com' && data.password === '123456') {
    return {
      token: 'mock-token',
      user: {
        id: '1',
        email: data.email,
        firstName: 'Тест',
        lastName: 'Пользователь',
        role: 'student',
      },
    }
  }

  throw new Error('Неверный email или пароль')
}

export const registerUser = async (data: RegisterInput) => {
  await wait(400)

  if (data.email === 'used@test.com') {
    throw new Error('Пользователь с таким email уже существует')
  }

  return {
    message: 'Пользователь успешно зарегистрирован',
    user: {
      id: Date.now().toString(),
      ...data,
    },
  }
}