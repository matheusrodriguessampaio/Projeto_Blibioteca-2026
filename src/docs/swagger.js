module.exports = {
  openapi: '3.0.3',
  info: {
    title: 'API do Sistema de Biblioteca',
    version: '1.0.0',
    description: 'Documentação das rotas de usuários, livros e empréstimos.',
  },
  servers: [{ url: 'http://localhost:3000', description: 'Servidor local' }],
  components: {
    securitySchemes: {
      perfilHeader: {
        type: 'apiKey',
        in: 'header',
        name: 'x-user-perfil',
        description: 'Perfil do usuário autenticado: bibliotecario ou leitor.',
      },
      userIdHeader: {
        type: 'apiKey',
        in: 'header',
        name: 'x-user-id',
        description: 'ID do usuário autenticado retornado no login.',
      },
    },
    schemas: {
      UsuarioCadastro: {
        type: 'object',
        required: ['nome', 'email', 'senha', 'perfil'],
        properties: {
          nome: { type: 'string', example: 'Ana Souza' },
          email: { type: 'string', example: 'ana@email.com' },
          senha: { type: 'string', example: '123456' },
          perfil: { type: 'string', enum: ['bibliotecario', 'leitor'], example: 'leitor' },
        },
      },
      Login: {
        type: 'object',
        required: ['email', 'senha'],
        properties: {
          email: { type: 'string', example: 'ana@email.com' },
          senha: { type: 'string', example: '123456' },
        },
      },
      Livro: {
        type: 'object',
        required: ['titulo', 'autor', 'quantidade_disponivel'],
        properties: {
          titulo: { type: 'string', example: 'Dom Casmurro' },
          autor: { type: 'string', example: 'Machado de Assis' },
          ano_publicacao: { type: 'integer', nullable: true, example: 1899 },
          quantidade_disponivel: { type: 'integer', example: 3 },
        },
      },
      EmprestimoCriacao: {
        type: 'object',
        required: ['livro_id'],
        properties: {
          livro_id: { type: 'integer', example: 1 },
        },
      },
      Erro: {
        type: 'object',
        properties: {
          message: { type: 'string', example: 'Mensagem de erro.' },
        },
      },
    },
  },
  paths: {
    '/api/auth/cadastro': {
      post: {
        tags: ['Autenticação e Usuários'],
        summary: 'Cadastra um usuário bibliotecário ou leitor.',
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/UsuarioCadastro' } } },
        },
        responses: {
          201: { description: 'Usuário cadastrado com sucesso.' },
          400: { description: 'Dados inválidos ou email já cadastrado.' },
        },
      },
    },
    '/api/auth/login': {
      post: {
        tags: ['Autenticação e Usuários'],
        summary: 'Realiza login e retorna o perfil do usuário.',
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/Login' } } },
        },
        responses: {
          200: { description: 'Login realizado com sucesso.' },
          400: { description: 'Campos obrigatórios ausentes.' },
          401: { description: 'Credenciais inválidas.' },
        },
      },
    },
    '/api/livros': {
      get: {
        tags: ['Livros'],
        summary: 'Lista todos os livros.',
        responses: { 200: { description: 'Lista de livros.' } },
      },
      post: {
        tags: ['Livros'],
        summary: 'Adiciona um livro. Apenas bibliotecário.',
        security: [{ userIdHeader: [], perfilHeader: [] }],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/Livro' } } },
        },
        responses: {
          201: { description: 'Livro cadastrado com sucesso.' },
          400: { description: 'Dados inválidos.' },
          401: { description: 'Cabeçalhos de autenticação ausentes.' },
          403: { description: 'Perfil sem permissão.' },
        },
      },
    },
    '/api/livros/{id}': {
      get: {
        tags: ['Livros'],
        summary: 'Obtém os detalhes de um livro.',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: {
          200: { description: 'Dados do livro.' },
          400: { description: 'ID inválido.' },
          404: { description: 'Livro não encontrado.' },
        },
      },
      put: {
        tags: ['Livros'],
        summary: 'Atualiza um livro. Apenas bibliotecário.',
        security: [{ userIdHeader: [], perfilHeader: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/Livro' } } },
        },
        responses: {
          200: { description: 'Livro atualizado com sucesso.' },
          400: { description: 'Dados inválidos.' },
          401: { description: 'Cabeçalhos de autenticação ausentes.' },
          403: { description: 'Perfil sem permissão.' },
          404: { description: 'Livro não encontrado.' },
        },
      },
      delete: {
        tags: ['Livros'],
        summary: 'Remove um livro. Apenas bibliotecário.',
        security: [{ userIdHeader: [], perfilHeader: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: {
          200: { description: 'Livro removido com sucesso.' },
          400: { description: 'ID inválido ou livro com empréstimos.' },
          401: { description: 'Cabeçalhos de autenticação ausentes.' },
          403: { description: 'Perfil sem permissão.' },
          404: { description: 'Livro não encontrado.' },
        },
      },
    },
    '/api/emprestimos': {
      post: {
        tags: ['Empréstimos'],
        summary: 'Cria um empréstimo. Apenas leitor.',
        security: [{ userIdHeader: [], perfilHeader: [] }],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/EmprestimoCriacao' } } },
        },
        responses: {
          201: { description: 'Empréstimo criado e estoque reduzido.' },
          400: { description: 'Livro indisponível ou dados inválidos.' },
          401: { description: 'Cabeçalhos de autenticação ausentes.' },
          403: { description: 'Perfil sem permissão.' },
          404: { description: 'Livro não encontrado.' },
        },
      },
      get: {
        tags: ['Empréstimos'],
        summary: 'Lista todos os empréstimos. Apenas bibliotecário.',
        security: [{ userIdHeader: [], perfilHeader: [] }],
        responses: {
          200: { description: 'Lista de empréstimos.' },
          401: { description: 'Cabeçalhos de autenticação ausentes.' },
          403: { description: 'Perfil sem permissão.' },
        },
      },
    },
    '/api/emprestimos/meus': {
      get: {
        tags: ['Empréstimos'],
        summary: 'Lista os empréstimos do leitor logado.',
        security: [{ userIdHeader: [], perfilHeader: [] }],
        responses: {
          200: { description: 'Lista de empréstimos do leitor.' },
          401: { description: 'Cabeçalhos de autenticação ausentes.' },
          403: { description: 'Perfil sem permissão.' },
        },
      },
    },
    '/api/emprestimos/{id}/devolver': {
      put: {
        tags: ['Empréstimos'],
        summary: 'Registra devolução e aumenta o estoque. Apenas bibliotecário.',
        security: [{ userIdHeader: [], perfilHeader: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: {
          200: { description: 'Devolução registrada com sucesso.' },
          400: { description: 'ID inválido ou empréstimo já devolvido.' },
          401: { description: 'Cabeçalhos de autenticação ausentes.' },
          403: { description: 'Perfil sem permissão.' },
          404: { description: 'Empréstimo não encontrado.' },
        },
      },
    },
  },
};
