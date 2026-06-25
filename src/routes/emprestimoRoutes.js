const express = require('express');
const {
  criarEmprestimo,
  devolverEmprestimo,
  listarEmprestimos,
  listarMeusEmprestimos,
} = require('../controllers/emprestimoController');
const { requireAuth, requirePerfil } = require('../middlewares/auth');

const router = express.Router();

router.post('/', requireAuth, requirePerfil('leitor'), criarEmprestimo);
router.get('/', requireAuth, requirePerfil('bibliotecario'), listarEmprestimos);
router.get('/meus', requireAuth, requirePerfil('leitor'), listarMeusEmprestimos);
router.put('/:id/devolver', requireAuth, requirePerfil('bibliotecario'), devolverEmprestimo);

module.exports = router;
