const { pool } = require('../config/db');
const { requiredFields } = require('../utils/validators');

async function cadastrarUsuario(req, res) {
  const missing = requiredFields(req.body, ['nome', 'email', 'senha', 'perfil']);
  if (missing.length) {
    return res.status(400).json({ message: `Campos obrigatórios ausentes: ${missing.join(', ')}.` });
  }

  const { nome, email, senha, perfil } = req.body;

  if (!['bibliotecario', 'leitor'].includes(perfil)) {
    return res.status(400).json({ message: 'Perfil deve ser bibliotecario ou leitor.' });
  }

  try {
    const [result] = await pool.execute(
      'INSERT INTO usuarios (nome, email, senha, perfil) VALUES (?, ?, ?, ?)',
      [nome.trim(), email.trim().toLowerCase(), senha, perfil],
    );

    return res.status(201).json({
      message: 'Usuário cadastrado com sucesso.',
      usuario: {
        id: result.insertId,
        nome: nome.trim(),
        email: email.trim().toLowerCase(),
        perfil,
      },
    });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ message: 'Já existe um usuário com este email.' });
    }
    throw error;
  }
}

async function login(req, res) {
  const missing = requiredFields(req.body, ['email', 'senha']);
  if (missing.length) {
    return res.status(400).json({ message: `Campos obrigatórios ausentes: ${missing.join(', ')}.` });
  }

  const { email, senha } = req.body;
  const [rows] = await pool.execute(
    'SELECT id, nome, email, perfil FROM usuarios WHERE email = ? AND senha = ? LIMIT 1',
    [email.trim().toLowerCase(), senha],
  );

  if (!rows.length) {
    return res.status(401).json({ message: 'Email ou senha inválidos.' });
  }

  return res.json({
    message: 'Login realizado com sucesso.',
    usuario: rows[0],
  });
}

module.exports = {
  cadastrarUsuario,
  login,
};
