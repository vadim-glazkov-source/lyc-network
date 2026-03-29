function LoginForm() {
  return (
    <div className="card auth-card">
      <h2>Вход</h2>
      <p className="hint">Войдите в аккаунт, чтобы открыть ленту и функции платформы.</p>

      <form className="form">
        <div className="form-group">
          <label htmlFor="email">Email</label>
          <input id="email" type="email" placeholder="Введите email" />
        </div>

        <div className="form-group">
          <label htmlFor="password">Пароль</label>
          <input id="password" type="password" placeholder="Введите пароль" />
        </div>

        <button type="submit">Войти</button>
      </form>

      <p className="auth-link">
        Нет аккаунта? <a href="/register">Зарегистрироваться</a>
      </p>
    </div>
  )
}

export default LoginForm