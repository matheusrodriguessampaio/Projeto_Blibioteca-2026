const API_URL = window.location.origin;

const state = {
  user: JSON.parse(localStorage.getItem('biblioteca_user') || 'null'),
  books: [],
};

function qs(selector) {
  return document.querySelector(selector);
}

function setMessage(selector, text, type = '') {
  const element = qs(selector);
  if (!element) return;
  element.textContent = text;
  element.className = `message ${type}`.trim();
}

function headers() {
  const base = { 'Content-Type': 'application/json' };
  if (state.user) {
    base['x-user-id'] = state.user.id;
    base['x-user-perfil'] = state.user.perfil;
  }
  return base;
}

async function request(path, options = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      ...headers(),
      ...(options.headers || {}),
    },
  });

  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await response.json() : {};

  if (!response.ok) {
    throw new Error(data.message || 'Não foi possível concluir a operação.');
  }

  return data;
}

function requireSession(expectedPerfil) {
  if (!state.user || state.user.perfil !== expectedPerfil) {
    window.location.href = 'index.html';
    return false;
  }

  const name = qs('#userName');
  if (name) name.textContent = `${state.user.nome} (${state.user.perfil})`;
  return true;
}

function setupLogout() {
  document.querySelectorAll('[data-logout]').forEach((button) => {
    button.addEventListener('click', () => {
      localStorage.removeItem('biblioteca_user');
      window.location.href = 'index.html';
    });
  });
}

function formatDate(value) {
  if (!value) return '-';
  const [year, month, day] = String(value).split('T')[0].split('-');
  return `${day}/${month}/${year}`;
}

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function statusBadge(status) {
  return `<span class="status ${status}">${status}</span>`;
}

function emptyRow(colspan, text) {
  return `<tr><td class="empty" colspan="${colspan}">${text}</td></tr>`;
}

function initLoginPage() {
  qs('#loginForm').addEventListener('submit', async (event) => {
    event.preventDefault();
    setMessage('#loginMessage', 'Entrando...');

    const formData = new FormData(event.currentTarget);
    const payload = Object.fromEntries(formData.entries());

    try {
      const data = await request('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      localStorage.setItem('biblioteca_user', JSON.stringify(data.usuario));
      window.location.href = data.usuario.perfil === 'bibliotecario' ? 'bibliotecario.html' : 'leitor.html';
    } catch (error) {
      setMessage('#loginMessage', error.message, 'error');
    }
  });

  qs('#registerForm').addEventListener('submit', async (event) => {
    event.preventDefault();
    setMessage('#registerMessage', 'Cadastrando...');

    const formData = new FormData(event.currentTarget);
    const payload = Object.fromEntries(formData.entries());

    try {
      await request('/api/auth/cadastro', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      event.currentTarget.reset();
      setMessage('#registerMessage', 'Cadastro realizado. Agora faça login.', 'success');
    } catch (error) {
      setMessage('#registerMessage', error.message, 'error');
    }
  });
}

async function loadBooksForLibrarian() {
  const table = qs('#booksTable');
  table.innerHTML = emptyRow(5, 'Carregando livros...');

  try {
    state.books = await request('/api/livros');
    if (!state.books.length) {
      table.innerHTML = emptyRow(5, 'Nenhum livro cadastrado.');
      return;
    }

    table.innerHTML = state.books.map((book) => `
      <tr>
        <td>${escapeHtml(book.titulo)}</td>
        <td>${escapeHtml(book.autor)}</td>
        <td>${book.ano_publicacao || '-'}</td>
        <td>${book.quantidade_disponivel}</td>
        <td class="actions-cell">
          <button type="button" class="secondary" data-edit-book="${book.id}">Editar</button>
          <button type="button" class="danger" data-delete-book="${book.id}">Excluir</button>
        </td>
      </tr>
    `).join('');
  } catch (error) {
    table.innerHTML = emptyRow(5, error.message);
  }
}

async function loadAllLoans() {
  const table = qs('#loansTable');
  table.innerHTML = emptyRow(6, 'Carregando empréstimos...');

  try {
    const loans = await request('/api/emprestimos');
    if (!loans.length) {
      table.innerHTML = emptyRow(6, 'Nenhum empréstimo cadastrado.');
      return;
    }

    table.innerHTML = loans.map((loan) => `
      <tr>
        <td>${escapeHtml(loan.leitor_nome)}</td>
        <td>${escapeHtml(loan.livro_titulo)}</td>
        <td>${formatDate(loan.data_emprestimo)}</td>
        <td>${formatDate(loan.data_devolucao_prevista)}</td>
        <td>${statusBadge(loan.status)}</td>
        <td class="actions-cell">
          <button type="button" data-return-loan="${loan.id}" ${loan.status === 'devolvido' ? 'disabled' : ''}>
            Aprovar devolução
          </button>
        </td>
      </tr>
    `).join('');
  } catch (error) {
    table.innerHTML = emptyRow(6, error.message);
  }
}

function resetBookForm() {
  qs('#bookForm').reset();
  qs('#bookForm [name="id"]').value = '';
  qs('#bookFormTitle').textContent = 'Cadastrar livro';
  qs('#cancelBookEdit').hidden = true;
}

function initLibrarianPage() {
  if (!requireSession('bibliotecario')) return;
  setupLogout();

  qs('#bookForm').addEventListener('submit', async (event) => {
    event.preventDefault();
    setMessage('#bookMessage', 'Salvando...');

    const formData = new FormData(event.currentTarget);
    const payload = Object.fromEntries(formData.entries());
    const bookId = payload.id;
    delete payload.id;
    payload.ano_publicacao = payload.ano_publicacao || null;
    payload.quantidade_disponivel = Number(payload.quantidade_disponivel);

    try {
      await request(bookId ? `/api/livros/${bookId}` : '/api/livros', {
        method: bookId ? 'PUT' : 'POST',
        body: JSON.stringify(payload),
      });
      resetBookForm();
      await loadBooksForLibrarian();
      setMessage('#bookMessage', 'Livro salvo com sucesso.', 'success');
    } catch (error) {
      setMessage('#bookMessage', error.message, 'error');
    }
  });

  qs('#booksTable').addEventListener('click', async (event) => {
    const editButton = event.target.closest('[data-edit-book]');
    const deleteButton = event.target.closest('[data-delete-book]');

    if (editButton) {
      const book = state.books.find((item) => String(item.id) === editButton.dataset.editBook);
      if (!book) return;
      qs('#bookFormTitle').textContent = 'Editar livro';
      qs('#bookForm [name="id"]').value = book.id;
      qs('#bookForm [name="titulo"]').value = book.titulo;
      qs('#bookForm [name="autor"]').value = book.autor;
      qs('#bookForm [name="ano_publicacao"]').value = book.ano_publicacao || '';
      qs('#bookForm [name="quantidade_disponivel"]').value = book.quantidade_disponivel;
      qs('#cancelBookEdit').hidden = false;
    }

    if (deleteButton && confirm('Deseja excluir este livro?')) {
      try {
        await request(`/api/livros/${deleteButton.dataset.deleteBook}`, { method: 'DELETE' });
        await loadBooksForLibrarian();
        setMessage('#bookMessage', 'Livro excluído com sucesso.', 'success');
      } catch (error) {
        setMessage('#bookMessage', error.message, 'error');
      }
    }
  });

  qs('#loansTable').addEventListener('click', async (event) => {
    const button = event.target.closest('[data-return-loan]');
    if (!button) return;

    try {
      await request(`/api/emprestimos/${button.dataset.returnLoan}/devolver`, { method: 'PUT' });
      await Promise.all([loadAllLoans(), loadBooksForLibrarian()]);
      setMessage('#bookMessage', 'Devolução aprovada e estoque atualizado.', 'success');
    } catch (error) {
      setMessage('#bookMessage', error.message, 'error');
    }
  });

  qs('#cancelBookEdit').addEventListener('click', resetBookForm);
  qs('#reloadBooks').addEventListener('click', loadBooksForLibrarian);
  qs('#reloadLoans').addEventListener('click', loadAllLoans);

  loadBooksForLibrarian();
  loadAllLoans();
}

async function loadAvailableBooks() {
  const table = qs('#availableBooksTable');
  table.innerHTML = emptyRow(5, 'Carregando livros...');

  try {
    const books = await request('/api/livros');
    const available = books.filter((book) => book.quantidade_disponivel > 0);
    if (!available.length) {
      table.innerHTML = emptyRow(5, 'Nenhum livro disponível no momento.');
      return;
    }

    table.innerHTML = available.map((book) => `
      <tr>
        <td>${escapeHtml(book.titulo)}</td>
        <td>${escapeHtml(book.autor)}</td>
        <td>${book.ano_publicacao || '-'}</td>
        <td>${book.quantidade_disponivel}</td>
        <td class="actions-cell">
          <button type="button" data-borrow-book="${book.id}">Solicitar empréstimo</button>
        </td>
      </tr>
    `).join('');
  } catch (error) {
    table.innerHTML = emptyRow(5, error.message);
  }
}

async function loadMyLoans() {
  const table = qs('#myLoansTable');
  table.innerHTML = emptyRow(6, 'Carregando seus empréstimos...');

  try {
    const loans = await request('/api/emprestimos/meus');
    if (!loans.length) {
      table.innerHTML = emptyRow(6, 'Você ainda não possui empréstimos.');
      return;
    }

    table.innerHTML = loans.map((loan) => `
      <tr>
        <td>${escapeHtml(loan.livro_titulo)}</td>
        <td>${escapeHtml(loan.livro_autor)}</td>
        <td>${formatDate(loan.data_emprestimo)}</td>
        <td>${formatDate(loan.data_devolucao_prevista)}</td>
        <td>${statusBadge(loan.status)}</td>
        <td class="actions-cell">
          <button type="button" class="secondary" data-request-return="${loan.id}" ${loan.status === 'devolvido' ? 'disabled' : ''}>
            Solicitar devolução
          </button>
        </td>
      </tr>
    `).join('');
  } catch (error) {
    table.innerHTML = emptyRow(6, error.message);
  }
}

function initReaderPage() {
  if (!requireSession('leitor')) return;
  setupLogout();

  qs('#availableBooksTable').addEventListener('click', async (event) => {
    const button = event.target.closest('[data-borrow-book]');
    if (!button) return;

    setMessage('#loanMessage', 'Solicitando empréstimo...');
    try {
      await request('/api/emprestimos', {
        method: 'POST',
        body: JSON.stringify({ livro_id: Number(button.dataset.borrowBook) }),
      });
      await Promise.all([loadAvailableBooks(), loadMyLoans()]);
      setMessage('#loanMessage', 'Empréstimo solicitado com sucesso.', 'success');
    } catch (error) {
      setMessage('#loanMessage', error.message, 'error');
    }
  });

  qs('#myLoansTable').addEventListener('click', (event) => {
    const button = event.target.closest('[data-request-return]');
    if (!button) return;
    setMessage(
      '#returnMessage',
      'Solicitação registrada na interface. Entregue o livro ao bibliotecário para aprovação da devolução.',
      'success',
    );
  });

  qs('#reloadBooks').addEventListener('click', loadAvailableBooks);
  qs('#reloadMyLoans').addEventListener('click', loadMyLoans);

  loadAvailableBooks();
  loadMyLoans();
}

const page = document.body.dataset.page;

if (page === 'login') initLoginPage();
if (page === 'bibliotecario') initLibrarianPage();
if (page === 'leitor') initReaderPage();
