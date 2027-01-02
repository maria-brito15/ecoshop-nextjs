# EcoShop

**Português** · [English](README.en.md)

Catálogo de produtos sustentáveis com um identificador de materiais por IA. Os produtos da marca EcoShop têm uma loja completa, com carrinho, pagamento e recibo, toda simulada: nada é cobrado nem entregue.

![Astro 7](https://img.shields.io/badge/Astro-7-BC52EE?logo=astro&logoColor=white)
![Next.js 15](https://img.shields.io/badge/Next.js-15-000000?logo=nextdotjs&logoColor=white)
![React 19](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?logo=postgresql&logoColor=white)
![Redis](https://img.shields.io/badge/Redis-FF4438?logo=redis&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?logo=docker&logoColor=white)
![Gemini API](https://img.shields.io/badge/Gemini_API-8E75B2?logo=googlegemini&logoColor=white)

**Demonstração:** https://maria-brito15.github.io/ecoshop-nextjs/pt/ ([em inglês](https://maria-brito15.github.io/ecoshop-nextjs/))

> **Status:** em desenvolvimento, fora de produção. O que já existe e o que falta está em [`docs/capabilities/`](docs/capabilities/README.md).

<img src="prints/home-pt.png" alt="Página inicial do EcoShop" width="420" />
<img src="prints/account-pt.png" alt="Conta com dados pessoais, acesso e avisos" width="420" />
<img src="prints/checkout-pt.png" alt="Pedido aguardando um Pix simulado" width="420" />

## Funcionalidades

- Catálogo com busca, filtro por categoria e página de cada produto, com certificações
- Cadastro, login e conta com dados pessoais, troca de e-mail e senha, e escolha de avisos
- Notificações no site sobre pedidos e favoritos
- Interface em português e inglês, com tema claro e escuro
- Página inicial com um jardim que cresce com os hábitos que a pessoa escolhe
- Loja simulada: favoritos, carrinho, endereço, frete, Pix, cartão, PayPal, boleto, recibo e acompanhamento do pedido
- Painel administrativo de pedidos, produtos, estoque, categorias, marcas e certificados
- EcoScan: identifica o material de uma foto e explica a sustentabilidade dele
- Conversa sobre sustentabilidade para quem está conectado

### A loja simulada

Entre com a conta de demonstração (`john@customer.com`, com a senha de `SEED_USER_PASSWORD`) e compre um produto da marca EcoShop. A conta já vem com pedidos, favoritos e endereços inventados.

| Parte | O que é real | O que é inventado |
|---|---|---|
| Estoque | Baixa junto com o pedido; a última unidade é vendida uma vez só | |
| Pedido | Preços calculados no servidor, prazo de 30 minutos para pagar, cancelamento que devolve o estoque | A entrega: você simula o envio e a chegada |
| Pagamento | Tentativas, recusas e novas tentativas ficam registradas | Os códigos de Pix e boleto e a conta do PayPal |
| Cartão | | Só quatro números públicos de teste são aceitos; qualquer outro é recusado e nunca é guardado |
| Endereço | | Gerado pelo sistema, com um CEP que não existe |
| Recibo | Os valores do pedido | O documento, que avisa que é uma simulação sem valor fiscal |

Os motivos estão na [ADR-0025](docs/architecture/adr/0025-simulated-store-for-own-brand.md).

### A demonstração

[A demonstração](https://maria-brito15.github.io/ecoshop-nextjs/pt/) tem todas as funcionalidades e abre sem instalar nada. Ela fica no GitHub Pages, que é gratuito, mas só serve arquivos: hospedar a API, o PostgreSQL e o Redis custaria dinheiro. Por isso, a API e o banco de dados rodam dentro do navegador de quem visita.

- As páginas, as rotas da API, as regras, as migrações e os dados iniciais são os mesmos do aplicativo.
- O Redis, a pasta de fotos, o EcoScan e a conversa são substituídos. O EcoScan e a conversa dão respostas de exemplo, com aviso.
- O que cada pessoa faz fica só no navegador dela, e é o mesmo nos dois idiomas.

O comando `npm run demo:build` gera o site em `.demo/out`. Os motivos estão na [ADR-0026](docs/architecture/adr/0026-static-demo-running-the-api-in-the-browser.md).

## Tecnologias

| Camada | Escolha |
|---|---|
| Site | Astro 7 com React 19 |
| API | Next.js 15 |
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
npm run seed:admin   # cria o administrador
npm run seed:store   # cria os produtos da loja
npm run dev          # API, na porta 3001

# em outro terminal
npm ci --prefix web && npm run dev:web   # site, na porta 3000
```

**No servidor:** use o `docker-compose.prod.yml`. Depois de criar o administrador, rode uma vez `docker compose -f docker-compose.prod.yml --profile bootstrap run --rm seed-store`; sem isso a loja fica vazia. Mais detalhes em [`docs/guides/run-and-test.md`](docs/guides/run-and-test.md).

## Estrutura do projeto

```
web/            # site (Astro e React)
app/            # rotas da API
services/       # regras de negócio
lib/            # código compartilhado
prisma/         # modelo de dados, migrações e dados iniciais
tests/          # testes
demo/           # versão estática para o GitHub Pages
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
npm run check --prefix web && npm run build --prefix web
```

O `npm test` precisa do PostgreSQL e do Redis. Use um banco separado, pois os testes criam usuários.

## Limitações

Situação verificada em 01/01/2027, requisito por requisito em [`docs/capabilities/`](docs/capabilities/README.md):

- Dos 233 testes de integração, 232 passam e 1 é ignorado.
- Só a demonstração está no ar. A versão completa precisa de um servidor para a API, o PostgreSQL e o Redis.
- A integração real com o Azure Custom Vision e com o Gemini não foi testada.
- A loja não tem cupons, avaliações nem devoluções, e exige uma conta para comprar.

## Licença

Projeto de portfólio, livre para uso como referência.

---

Desenvolvido por [Duda P. Brito](https://dudabrito.netlify.app/)

Se este projeto te ajudou, [me paga um café no Ko-fi](https://ko-fi.com/dudapbrt) ☕
