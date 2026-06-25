CREATE DATABASE IF NOT EXISTS biblioteca_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE biblioteca_db;

CREATE TABLE IF NOT EXISTS usuarios (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nome VARCHAR(150) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  senha VARCHAR(255) NOT NULL,
  perfil ENUM('bibliotecario', 'leitor') NOT NULL,
  criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS livros (
  id INT AUTO_INCREMENT PRIMARY KEY,
  titulo VARCHAR(180) NOT NULL,
  autor VARCHAR(150) NOT NULL,
  ano_publicacao INT NULL,
  quantidade_disponivel INT NOT NULL,
  criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT chk_livros_quantidade CHECK (quantidade_disponivel >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS emprestimos (
  id INT AUTO_INCREMENT PRIMARY KEY,
  livro_id INT NOT NULL,
  leitor_id INT NOT NULL,
  data_emprestimo DATE NOT NULL,
  data_devolucao_prevista DATE NOT NULL,
  data_devolucao_real DATE NULL,
  status ENUM('ativo', 'devolvido', 'atrasado') NOT NULL DEFAULT 'ativo',
  criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_emprestimos_livros
    FOREIGN KEY (livro_id) REFERENCES livros(id)
    ON UPDATE CASCADE
    ON DELETE RESTRICT,
  CONSTRAINT fk_emprestimos_usuarios
    FOREIGN KEY (leitor_id) REFERENCES usuarios(id)
    ON UPDATE CASCADE
    ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO usuarios (nome, email, senha, perfil)
VALUES
  ('Bibliotecario Demo', 'bibliotecario@demo.com', '123456', 'bibliotecario'),
  ('Leitor Demo', 'leitor@demo.com', '123456', 'leitor')
ON DUPLICATE KEY UPDATE nome = VALUES(nome);

INSERT INTO livros (titulo, autor, ano_publicacao, quantidade_disponivel)
VALUES
  ('Dom Casmurro', 'Machado de Assis', 1899, 4),
  ('A Hora da Estrela', 'Clarice Lispector', 1977, 2),
  ('O Cortico', 'Aluisio Azevedo', 1890, 3)
ON DUPLICATE KEY UPDATE titulo = VALUES(titulo);
