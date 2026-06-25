const express = require('express');
const {
  criarLivro,
  listarLivros,
  obterLivro,
  atualizarLivro,
  removerLivro,
} = require('../controllers/livroController');
const { requireAuth, requirePerfil } = require('../middlewares/auth');

const router = express.Router();

router.get('/', listarLivros);
router.get('/:id', obterLivro);
router.post('/', requireAuth, requirePerfil('bibliotecario'), criarLivro);
router.put('/:id', requireAuth, requirePerfil('bibliotecario'), atualizarLivro);
router.delete('/:id', requireAuth, requirePerfil('bibliotecario'), removerLivro);

module.exports = router;
