# Sistema de Gerenciamento de Empréstimos de Livros

Aplicação completa para uma biblioteca, com API em Node.js + Express, banco MySQL em Docker, documentação Swagger e frontend tradicional em HTML, CSS e JavaScript puro.

## Estrutura do projeto

```text
Biblioteca/
  docker/
    mysql/
      init.sql
  public/
    css/
      style.css
    js/
      app.js
    index.html
    bibliotecario.html
    leitor.html
  src/
    config/
      db.js
    controllers/
    docs/
      swagger.js
    middlewares/
    routes/
    utils/
  .env
  .gitignore
  docker-compose.yml
  package.json
  server.js
```

## 1. Clonar ou abrir o projeto

Se estiver usando Git:

```bash
git clone <url-do-repositorio>
cd Biblioteca
```

Se você já tem a pasta localmente, abra a pasta `Biblioteca` no terminal.

## 2. Instalar dependências do Node.js

```bash
npm install
```

Principais dependências usadas:

- `express`
- `mysql2`
- `dotenv`
- `cors`
- `swagger-ui-express`

## 3. Configurar o arquivo `.env`

Crie um arquivo `.env` na raiz do projeto com este conteúdo:

```env
PORT=3000
DB_HOST=localhost
DB_PORT=3306
DB_USER=biblioteca_user
DB_PASSWORD=biblioteca_password
DB_NAME=biblioteca_db
```

Esses valores já combinam com o `docker-compose.yml`.

## 4. Subir o MySQL com Docker Compose

```bash
docker compose up -d
```

O MySQL ficará disponível em `localhost:3306`.

Na primeira execução, o Docker usa o arquivo `docker/mysql/init.sql` para criar:

- tabela `usuarios`
- tabela `livros`
- tabela `emprestimos`
- usuários e livros de demonstração

Contas de demonstração:

```text
Bibliotecário
Email: bibliotecario@demo.com
Senha: 123456

Leitor
Email: leitor@demo.com
Senha: 123456
```

## 5. Executar migração ou inicialização do banco

Não há comando separado de migração. A inicialização é automática pelo Docker na primeira criação do volume.

Se precisar recriar o banco do zero:

```bash
docker compose down -v
docker compose up -d
```

## 6. Iniciar o servidor backend

```bash
npm start
```

Modo desenvolvimento com reinício automático do Node:

```bash
npm run dev
```

Servidor:

```text
http://localhost:3000
```

## 7. Abrir e testar o frontend

Com o servidor rodando, abra:

```text
http://localhost:3000/index.html
```

Fluxo recomendado:

1. Faça login como bibliotecário para cadastrar livros e aprovar devoluções.
2. Faça login como leitor para solicitar empréstimos.
3. Volte ao painel do bibliotecário para aprovar uma devolução.

O frontend usa `localStorage` para guardar o usuário logado e envia os cabeçalhos:

```text
x-user-id
x-user-perfil
```

## 8. Acessar a documentação Swagger

Com o servidor rodando, acesse:

```text
http://localhost:3000/api-docs
```

A documentação lista todas as rotas de autenticação, livros e empréstimos, incluindo parâmetros, corpos JSON e respostas de sucesso ou erro.

## Rotas principais da API

Autenticação:

- `POST /api/auth/cadastro`
- `POST /api/auth/login`

Livros:

- `POST /api/livros`
- `GET /api/livros`
- `GET /api/livros/:id`
- `PUT /api/livros/:id`
- `DELETE /api/livros/:id`

Empréstimos:

- `POST /api/emprestimos`
- `PUT /api/emprestimos/:id/devolver`
- `GET /api/emprestimos`
- `GET /api/emprestimos/meus`

## Observações de segurança

Este projeto simula autenticação para fins didáticos. Em produção, use senhas com hash seguro, JWT real, HTTPS, validações mais rígidas e controle de sessão no backend.
