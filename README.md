<p align="center">
  <img src="favicon.svg" width="92" alt="Logo do TurmaMIX: uma roleta colorida">
</p>

<h1 align="center">TurmaMIX</h1>

<p align="center">
  Sorteio visual de grupos para professores: cadastre a turma, marque os presentes e gire as roletas de alunos e de grupos.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/status-MVP%20funcional-2563eb" alt="Status: MVP funcional">
  <img src="https://img.shields.io/badge/depend%C3%AAncias-nenhuma-0f9f6e" alt="Sem dependências">
  <img src="https://img.shields.io/badge/dados-local--first-7c3aed" alt="Dados local-first">
</p>

---

## Sobre o projeto

Dividir uma turma em grupos parece simples, mas costuma gerar demora, repetição das mesmas formações e discussões sobre justiça. O **TurmaMIX** transforma essa tarefa em um sorteio visual e transparente.

O professor cadastra os alunos, define o tamanho dos grupos e gira duas roletas: a primeira escolhe o aluno, a segunda escolhe o grupo. Cada aluno participa uma única vez, e o resultado final pode ser impresso, salvo em PDF ou copiado em texto.

O projeto é **local-first**: funciona no navegador, sem login, sem instalação e sem enviar nomes para servidores. Os dados ficam somente no dispositivo de quem usa.

## Acesse e teste o site

### Opção 1 — Demonstração online

Depois de publicar o projeto no GitHub Pages, o site fica disponível em:

```text
https://SEU-USUARIO.github.io/TurmaMIX/
```

> Substitua `SEU-USUARIO` pelo seu nome de usuário do GitHub. Enquanto a demonstração não estiver publicada, use uma das opções locais abaixo.

### Opção 2 — Baixar e abrir direto

1. Clique em **Code → Download ZIP** nesta página do GitHub.
2. Extraia o arquivo ZIP.
3. Abra a pasta `TurmaMIX` e dê **duplo clique em `index.html`**.

O site funciona direto no navegador, inclusive abrindo o arquivo localmente. Não é necessário instalar nada.

### Opção 3 — Clonar o repositório

```bash
git clone https://github.com/SEU-USUARIO/TurmaMIX.git
cd TurmaMIX
```

Depois, abra o arquivo `index.html` no navegador.

Se preferir servir a pasta localmente:

```bash
python -m http.server 8000
```

E acesse:

```text
http://localhost:8000
```

> O projeto foi feito para Chrome, Edge e Firefox atuais. Não há etapa de build, gerenciador de pacotes ou dependências externas.

## Como usar em três passos

1. **Cadastre a turma.** Crie a turma e adicione os alunos digitando, colando uma lista ou importando um CSV. O limite é de 60 alunos por turma.
2. **Prepare o sorteio.** Marque os presentes, escolha o tamanho dos grupos, defina como tratar a sobra e personalize os nomes dos grupos.
3. **Gire as roletas.** Primeiro a roleta sorteia o aluno; depois, a roleta escolhe um grupo com vaga. Ao final, imprima, salve em PDF ou copie o resultado.

## Funcionalidades principais

### Turmas e alunos
- Criação, edição e exclusão de turmas.
- Cadastro de alunos manual, por colagem de lista ou importação de CSV.
- Detecção de nomes repetidos.
- Limite de 60 alunos por turma.
- Busca de alunos por nome.

### Preparação do sorteio
- Marcação de presença e ausência, com ações “marcar todos” e “desmarcar todos”.
- Tamanho de grupo ajustável entre 2 e 12 alunos.
- Prévia da quantidade de grupos e dos tamanhos antes de começar.
- Duas formas de tratar a sobra: distribuir igualmente ou formar um grupo extra.
- Nomes de grupos personalizáveis.

### Sorteio
- Roleta de alunos com sorteio aleatório.
- Roleta de grupos considerando apenas grupos com vaga.
- Animação de giro, destaque do aluno sorteado e confirmação da alocação.
- Alocação automática quando resta somente uma vaga.
- Salvamento automático do progresso.
- Retomada de um sorteio interrompido.
- Confete e transições de acordo com a etapa do sorteio.

### Resultados
- Cartões com todos os grupos e integrantes.
- Impressão ou salvamento em PDF com layout próprio para papel.
- Cópia do resultado em texto.
- Acesso ao último resultado da turma.
- Início de uma nova atividade sem perder os alunos cadastrados.

### Interface e privacidade
- Identidade visual azul durante o cadastro.
- Tons de vermelho e cores vivas durante o sorteio.
- Logo com símbolo de roleta.
- Layout responsivo para computador, projetor, tablet e celular.
- Navegação por teclado e foco visível.
- Dados salvos apenas no `localStorage` do navegador.
- Nenhum login, anúncio, rastreamento ou envio de dados para a internet.

## Privacidade e armazenamento

Os nomes, turmas e resultados ficam no navegador utilizado. Isso significa que:

- não é necessário criar conta;
- o site funciona sem internet depois de carregado;
- limpar os dados do site no navegador apaga as turmas cadastradas;
- outro navegador ou outro computador não verá os mesmos dados automaticamente;
- ao publicar no GitHub Pages, os dados de cada visitante ficam no navegador dele, não no repositório.

## Melhorias futuras

O núcleo atual foi mantido intencionalmente simples. Algumas evoluções previstas:

- **Roleta opcional de temas**, com cadastro de temas e um tema único por grupo.
- **Notas dos alunos e equilíbrio por desempenho**, para formar grupos mais homogêneos.
- **Auto-cadastro por QR code**, com Supabase como ponte temporária para receber nomes.
- **Histórico completo de sorteios**, com detalhes de cada sessão.
- **Backup e restauração em JSON** dos dados locais.
- **Modo projetor dedicado**, com tipografia ampliada e controles reduzidos.
- **Efeitos sonoros sintetizados**, com opção de silenciar.
- **Aplicativo instalável (PWA)** para uso offline mais confortável.
- **Mais opções de acessibilidade e personalização visual**.

## Tecnologias

- HTML5
- CSS3
- JavaScript puro (sem frameworks)
- SVG para as roletas e a identidade visual
- Web Crypto API para sorteios aleatórios
- `localStorage` para persistência local

## Estrutura do projeto

```text
TurmaMIX/
├── index.html
├── favicon.svg
├── README.md
├── css/
│   ├── base.css      # identidade, cadastro e configuração
│   └── draw.css      # sorteio, resultados, diálogos e impressão
└── js/
    ├── store.js      # persistência em localStorage
    ├── wheel.js      # roleta SVG e sorteio aleatório
    └── app.js        # telas, fluxos e eventos
```

## Desenvolvedores

Projeto desenvolvido por:

- **Francisco José**
- **Lucas Ernandes**

---

<p align="center">
  Feito para deixar a formação de grupos mais rápida, visual e justa.
</p>
