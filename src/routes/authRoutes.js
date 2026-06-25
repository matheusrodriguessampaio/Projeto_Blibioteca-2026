const express = require('express');
const { cadastrarUsuario, login } = require('../controllers/authController');

const router = express.Router();

router.post('/cadastro', cadastrarUsuario);
router.post('/login', login);

module.exports = router;
