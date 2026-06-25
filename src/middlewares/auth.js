function requireAuth(req, res, next) {
  const userId = Number(req.header('x-user-id'));
  const perfil = req.header('x-user-perfil');

  if (!userId || !['bibliotecario', 'leitor'].includes(perfil)) {
    return res.status(401).json({
      message: 'Informe x-user-id e x-user-perfil nos cabeçalhos da requisição.',
    });
  }

  req.user = { id: userId, perfil };
  return next();
}

function requirePerfil(...perfisPermitidos) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Usuário não autenticado.' });
    }

    if (!perfisPermitidos.includes(req.user.perfil)) {
      return res.status(403).json({ message: 'Você não tem permissão para executar esta ação.' });
    }

    return next();
  };
}

module.exports = {
  requireAuth,
  requirePerfil,
};
