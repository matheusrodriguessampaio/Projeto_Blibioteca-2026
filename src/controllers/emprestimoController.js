const { pool } = require('../config/db');
const { requiredFields, isPositiveInteger, toMysqlDate, addDays } = require('../utils/validators');

async function criarEmprestimo(req, res) {
  const missing = requiredFields(req.body, ['livro_id']);
  if (missing.length) {
    return res.status(400).json({ message: `Campos obrigatórios ausentes: ${missing.join(', ')}.` });
  }

  if (!isPositiveInteger(req.body.livro_id)) {
    return res.status(400).json({ message: 'ID do livro inválido.' });
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [livros] = await connection.execute(
      'SELECT id, quantidade_disponivel FROM livros WHERE id = ? FOR UPDATE',
      [req.body.livro_id],
    );

    if (!livros.length) {
      await connection.rollback();
      return res.status(404).json({ message: 'Livro não encontrado.' });
    }

    if (livros[0].quantidade_disponivel <= 0) {
      await connection.rollback();
      return res.status(400).json({ message: 'Livro sem exemplares disponíveis.' });
    }

    const hoje = new Date();
    const dataEmprestimo = toMysqlDate(hoje);
    const dataPrevista = toMysqlDate(addDays(hoje, 14));

    const [result] = await connection.execute(
      `INSERT INTO emprestimos
        (livro_id, leitor_id, data_emprestimo, data_devolucao_prevista, status)
       VALUES (?, ?, ?, ?, 'ativo')`,
      [req.body.livro_id, req.user.id, dataEmprestimo, dataPrevista],
    );

    await connection.execute(
      'UPDATE livros SET quantidade_disponivel = quantidade_disponivel - 1 WHERE id = ?',
      [req.body.livro_id],
    );

    await connection.commit();

    return res.status(201).json({
      message: 'Empréstimo criado com sucesso.',
      emprestimo: {
        id: result.insertId,
        livro_id: Number(req.body.livro_id),
        leitor_id: req.user.id,
        data_emprestimo: dataEmprestimo,
        data_devolucao_prevista: dataPrevista,
        status: 'ativo',
      },
    });
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

async function devolverEmprestimo(req, res) {
  if (!isPositiveInteger(req.params.id)) {
    return res.status(400).json({ message: 'ID do empréstimo inválido.' });
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [emprestimos] = await connection.execute(
      'SELECT id, livro_id, status FROM emprestimos WHERE id = ? FOR UPDATE',
      [req.params.id],
    );

    if (!emprestimos.length) {
      await connection.rollback();
      return res.status(404).json({ message: 'Empréstimo não encontrado.' });
    }

    if (emprestimos[0].status === 'devolvido') {
      await connection.rollback();
      return res.status(400).json({ message: 'Este empréstimo já foi devolvido.' });
    }

    await connection.execute(
      `UPDATE emprestimos
       SET data_devolucao_real = ?, status = 'devolvido'
       WHERE id = ?`,
      [toMysqlDate(), req.params.id],
    );

    await connection.execute(
      'UPDATE livros SET quantidade_disponivel = quantidade_disponivel + 1 WHERE id = ?',
      [emprestimos[0].livro_id],
    );

    await connection.commit();
    return res.json({ message: 'Devolução registrada com sucesso.' });
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

async function listarEmprestimos(_req, res) {
  const [rows] = await pool.execute(`
    SELECT
      e.id,
      e.livro_id,
      e.leitor_id,
      e.data_emprestimo,
      e.data_devolucao_prevista,
      e.data_devolucao_real,
      CASE
        WHEN e.status != 'devolvido' AND e.data_devolucao_prevista < CURDATE() THEN 'atrasado'
        ELSE e.status
      END AS status,
      l.titulo AS livro_titulo,
      u.nome AS leitor_nome,
      u.email AS leitor_email
    FROM emprestimos e
    INNER JOIN livros l ON l.id = e.livro_id
    INNER JOIN usuarios u ON u.id = e.leitor_id
    ORDER BY e.data_emprestimo DESC, e.id DESC
  `);

  return res.json(rows);
}

async function listarMeusEmprestimos(req, res) {
  const [rows] = await pool.execute(
    `
      SELECT
        e.id,
        e.livro_id,
        e.data_emprestimo,
        e.data_devolucao_prevista,
        e.data_devolucao_real,
        CASE
          WHEN e.status != 'devolvido' AND e.data_devolucao_prevista < CURDATE() THEN 'atrasado'
          ELSE e.status
        END AS status,
        l.titulo AS livro_titulo,
        l.autor AS livro_autor
      FROM emprestimos e
      INNER JOIN livros l ON l.id = e.livro_id
      WHERE e.leitor_id = ?
      ORDER BY e.data_emprestimo DESC, e.id DESC
    `,
    [req.user.id],
  );

  return res.json(rows);
}

module.exports = {
  criarEmprestimo,
  devolverEmprestimo,
  listarEmprestimos,
  listarMeusEmprestimos,
};
