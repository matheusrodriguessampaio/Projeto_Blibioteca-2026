const { pool } = require('../config/db');
const { requiredFields, isPositiveInteger } = require('../utils/validators');

async function criarLivro(req, res) {
  const missing = requiredFields(req.body, ['titulo', 'autor', 'quantidade_disponivel']);
  if (missing.length) {
    return res.status(400).json({ message: `Campos obrigatórios ausentes: ${missing.join(', ')}.` });
  }

  const { titulo, autor, ano_publicacao, quantidade_disponivel } = req.body;
  const quantidade = Number(quantidade_disponivel);

  if (!Number.isInteger(quantidade) || quantidade < 0) {
    return res.status(400).json({ message: 'Quantidade disponível deve ser um número inteiro maior ou igual a zero.' });
  }

  if (ano_publicacao && !Number.isInteger(Number(ano_publicacao))) {
    return res.status(400).json({ message: 'Ano de publicação deve ser um número inteiro.' });
  }

  const [result] = await pool.execute(
    'INSERT INTO livros (titulo, autor, ano_publicacao, quantidade_disponivel) VALUES (?, ?, ?, ?)',
    [titulo.trim(), autor.trim(), ano_publicacao || null, quantidade],
  );

  return res.status(201).json({
    message: 'Livro cadastrado com sucesso.',
    livro: {
      id: result.insertId,
      titulo: titulo.trim(),
      autor: autor.trim(),
      ano_publicacao: ano_publicacao || null,
      quantidade_disponivel: quantidade,
    },
  });
}

async function listarLivros(_req, res) {
  const [rows] = await pool.execute('SELECT * FROM livros ORDER BY titulo ASC');
  return res.json(rows);
}

async function obterLivro(req, res) {
  if (!isPositiveInteger(req.params.id)) {
    return res.status(400).json({ message: 'ID do livro inválido.' });
  }

  const [rows] = await pool.execute('SELECT * FROM livros WHERE id = ?', [req.params.id]);
  if (!rows.length) {
    return res.status(404).json({ message: 'Livro não encontrado.' });
  }

  return res.json(rows[0]);
}

async function atualizarLivro(req, res) {
  if (!isPositiveInteger(req.params.id)) {
    return res.status(400).json({ message: 'ID do livro inválido.' });
  }

  const missing = requiredFields(req.body, ['titulo', 'autor', 'quantidade_disponivel']);
  if (missing.length) {
    return res.status(400).json({ message: `Campos obrigatórios ausentes: ${missing.join(', ')}.` });
  }

  const { titulo, autor, ano_publicacao, quantidade_disponivel } = req.body;
  const quantidade = Number(quantidade_disponivel);

  if (!Number.isInteger(quantidade) || quantidade < 0) {
    return res.status(400).json({ message: 'Quantidade disponível deve ser um número inteiro maior ou igual a zero.' });
  }

  const [result] = await pool.execute(
    'UPDATE livros SET titulo = ?, autor = ?, ano_publicacao = ?, quantidade_disponivel = ? WHERE id = ?',
    [titulo.trim(), autor.trim(), ano_publicacao || null, quantidade, req.params.id],
  );

  if (result.affectedRows === 0) {
    return res.status(404).json({ message: 'Livro não encontrado.' });
  }

  return res.json({ message: 'Livro atualizado com sucesso.' });
}

async function removerLivro(req, res) {
  if (!isPositiveInteger(req.params.id)) {
    return res.status(400).json({ message: 'ID do livro inválido.' });
  }

  try {
    const [result] = await pool.execute('DELETE FROM livros WHERE id = ?', [req.params.id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Livro não encontrado.' });
    }

    return res.json({ message: 'Livro removido com sucesso.' });
  } catch (error) {
    if (error.code === 'ER_ROW_IS_REFERENCED_2') {
      return res.status(400).json({ message: 'Não é possível remover livro com empréstimos vinculados.' });
    }
    throw error;
  }
}

module.exports = {
  criarLivro,
  listarLivros,
  obterLivro,
  atualizarLivro,
  removerLivro,
};
