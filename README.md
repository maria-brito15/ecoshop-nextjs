# EcoShop

**Português** · [English](README.en.md)

Catálogo de produtos sustentáveis com um identificador de materiais por IA. É uma vitrine: não há carrinho, pedidos nem pagamento.

![Next.js 15](https://img.shields.io/badge/Next.js-15-000000?logo=nextdotjs&logoColor=white)
![React 19](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?logo=postgresql&logoColor=white)
![Redis](https://img.shields.io/badge/Redis-FF4438?logo=redis&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?logo=docker&logoColor=white)
![Gemini API](https://img.shields.io/badge/Gemini_API-8E75B2?logo=googlegemini&logoColor=white)

> **Status:** em desenvolvimento, fora de produção. O que já existe e o que falta está em [`docs/capabilities/`](docs/capabilities/README.md).

<img src="prints/home.png" alt="Página inicial do EcoShop" width="420" />

## Funcionalidades

- Catálogo com busca, filtro por categoria e página de cada produto, com certificações
- Cadastro, login e perfil de usuário
- Painel administrativo de produtos, categorias, marcas e certificados
- EcoScan: identifica o material de uma foto e explica a sustentabilidade dele
- API de conversa sobre sustentabilidade, ainda sem interface

## Tecnologias

| Camada | Escolha |
|---|---|
| Framework | Next.js 15 (App Router) e React 19 |
| Linguagem | TypeScript |
| Estilos | Tailwind CSS |
| Banco de dados | PostgreSQL 16 com Prisma 7 |
| Cache | Redis 7 |
| IA | Azure Custom Vision e Google Gemini |
| Login e validação | JWT (jose) em cookie `httpOnly` e Zod |
| Infraestrutura | Docker Compose e GitHub Actions |

## Como executar

É preciso ter Docker e, para rodar sem containers, Node.js 22.

```bash
git clone https://github.com/maria-brito15/ecoshop-nextjs.git
cd ecoshop-nextjs
cp .env.example .env
docker compose up --build   # http://localhost:3000
```

Preencha o `.env` antes de iniciar. Estas variáveis são obrigatórias, e o Docker Compose avisa se alguma faltar:

| Variável | Observação |
|---|---|
| `JWT_SECRET` | Segredo das sessões |
| `POSTGRES_PASSWORD`, `REDIS_PASSWORD` | Senhas dos serviços |
| `ADMIN_PASSWORD`, `SEED_USER_PASSWORD` | Pelo menos 12 caracteres |
| `GEMINI_KEY`, `AZURE_VISION_*` | Só para os recursos de IA |

O `.env.example` explica como gerar cada valor. Em desenvolvimento, o Compose também cadastra dados de demonstração.

**Sem Docker:** inicie o PostgreSQL 16 e o Redis 7, defina `DATABASE_URL` e `REDIS_URL` e rode:

```bash
npm ci
npx prisma migrate deploy
npx tsx prisma/seed-admin.ts   # cria o administrador
npm run dev
```

O comando `npm run seed:admin` não funciona, pois está no lugar errado do `package.json`. Mais detalhes em [`docs/guides/run-and-test.md`](docs/guides/run-and-test.md).

## Estrutura do projeto

```
app/            # páginas e rotas da API
services/       # regras de negócio
lib/            # código compartilhado
prisma/         # modelo de dados, migrações e dados iniciais
tests/          # testes
specs/          # especificações das mudanças
docs/           # capacidades, arquitetura e guias
scripts/        # verificações do projeto
```

## Documentação

O projeto segue Spec-Driven Development. O código e a documentação são em inglês.

| Assunto | Documento |
|---|---|
| Regras do projeto | [`constitution.md`](.specify/memory/constitution.md) |
| Comportamento por funcionalidade | [`docs/capabilities/`](docs/capabilities/README.md) |
| Decisões de arquitetura | [`docs/architecture/adr/`](docs/architecture/adr/README.md) |
| Fluxo de trabalho | [`docs/guides/sdd-flow.md`](docs/guides/sdd-flow.md) |
| Instruções para o Claude Code | [`CLAUDE.md`](CLAUDE.md) |

## Testes

```bash
npm run lint && npx tsc --noEmit && npm test && npm run sdd:check && npm run build
```

O `npm test` precisa do PostgreSQL e do Redis. Use um banco separado, pois os testes criam usuários.

## Limitações

Situação verificada em 10/11/2026, com detalhes em [`docs/discovery/2026-11-coleta/`](docs/discovery/2026-11-coleta):

- Dos 47 testes, 40 passam, 6 estão marcados como pendentes por defeitos conhecidos e 1 é ignorado.
- As 5 execuções registradas no GitHub Actions falharam na etapa `Lint & Build`.
- `npm run sdd:check` falha: três tarefas em `specs/` não citam um requisito. No Windows, há também um problema com os caminhos dos arquivos.
- A página `/ia-scan` está aberta a visitantes, mas deveria exigir login.
- O histórico de produtos vistos no perfil ainda não é gravado.
- A integração real com o Azure Custom Vision não foi testada.

## Licença

Projeto de portfólio, livre para uso como referência.

---

Desenvolvido por [Maria Brito](https://dudabrito.netlify.app/)

Se este projeto te ajudou, [me paga um café no Ko-fi](https://ko-fi.com/dudapbrt) ☕
