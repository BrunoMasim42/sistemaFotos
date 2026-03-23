const { login } = require('../services/authService');

function loginController(req, res) {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ message: 'Informe e-mail e senha.' });
  }

  const result = login(email, password);
  if (!result) {
    return res.status(401).json({ message: 'Credenciais inválidas.' });
  }

  res.cookie('token', result.token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: false,
    maxAge: 7 * 24 * 60 * 60 * 1000
  });

  return res.json({ message: 'Login realizado com sucesso.', user: result.user });
}

function logoutController(_, res) {
  res.clearCookie('token');
  return res.json({ message: 'Logout realizado com sucesso.' });
}

function meController(req, res) {
  return res.json({ user: req.user });
}

module.exports = { loginController, logoutController, meController };
