# ⚽ Craque Online

Jogo de gerenciamento de futebol para desafiar amigos: cada um entra com a própria
conta Google, escala o time, tranca a tática e envia o desafio pelo apelido ou nome
do clube do amigo. Quem aceita decide a partida — a simulação roda **no servidor**,
com a seed selada no desafio, então ninguém rerola o placar. Clubes e jogadores
100% fictícios.

**Stack:** Next.js 14 (App Router, TypeScript) · NextAuth (login Google) ·
Postgres via `@vercel/postgres` (Neon free tier no marketplace da Vercel).

---

## Rodando localmente

```bash
npm install
cp .env.example .env.local   # preencha os valores (veja abaixo)
npm run dev                  # http://localhost:3000
```

Depois de subir com o banco configurado, visite **`/api/setup` uma vez** para criar as tabelas.

---

## Deploy na Vercel (passo a passo)

### 1. Suba o código para o GitHub

```bash
git init && git add -A && git commit -m "Craque Online"
# crie um repositório no GitHub e:
git remote add origin git@github.com:SEU_USUARIO/craque-online.git
git push -u origin main
```

### 2. Importe na Vercel

- Em [vercel.com/new](https://vercel.com/new), importe o repositório. Framework: Next.js (detectado automaticamente). Pode fazer o primeiro deploy já — vai buildar, mas o login ainda não funciona sem as variáveis.

### 3. Crie o banco Postgres gratuito

- No projeto na Vercel → aba **Storage** → **Create Database** → escolha **Neon (Postgres)**, plano **Free** → **Connect** ao projeto.
- Isso injeta automaticamente as variáveis de conexão (incluindo `POSTGRES_URL`) no projeto. Se por acaso só existir `DATABASE_URL`, crie uma env `POSTGRES_URL` com o mesmo valor.

### 4. Crie as credenciais Google (login com Gmail)

1. Acesse [console.cloud.google.com](https://console.cloud.google.com) → crie um projeto (ex.: "craque-online").
2. **APIs e serviços → Tela de permissão OAuth**: tipo **Externo**, preencha nome do app e seu email. Em "Público-alvo", adicione você e seu amigo como *test users* (ou publique o app).
3. **APIs e serviços → Credenciais → Criar credenciais → ID do cliente OAuth → Aplicativo da Web**:
   - **Origens JavaScript autorizadas:** `https://SEU-APP.vercel.app` e `http://localhost:3000`
   - **URIs de redirecionamento autorizados:**
     - `https://SEU-APP.vercel.app/api/auth/callback/google`
     - `http://localhost:3000/api/auth/callback/google`
4. Guarde o **Client ID** e o **Client Secret**.

### 5. Variáveis de ambiente na Vercel

Projeto → **Settings → Environment Variables**:

| Nome | Valor |
|---|---|
| `NEXTAUTH_SECRET` | resultado de `openssl rand -base64 32` |
| `NEXTAUTH_URL` | `https://SEU-APP.vercel.app` |
| `GOOGLE_CLIENT_ID` | do passo 4 |
| `GOOGLE_CLIENT_SECRET` | do passo 4 |
| `POSTGRES_URL` | (criada automaticamente pela integração Neon) |

Depois de salvar, faça **Redeploy** (Deployments → ⋯ → Redeploy) para as variáveis valerem.

### 6. Crie as tabelas

Visite **`https://SEU-APP.vercel.app/api/setup`** uma única vez. Deve responder
`{"ok":true}`. (A rota só executa `CREATE TABLE IF NOT EXISTS` — é idempotente e
não apaga nada; se preferir, remova-a depois.)

### 7. Joguem!

- Você entra com seu Gmail → cria o perfil (apelido + clube).
- Manda o link do app para seu amigo → ele entra com o Gmail dele e cria o perfil.
- **Novo desafio** → digite `@apelido` dele ou o nome do clube → escale → enviar.
- Ele aceita na caixa de entrada, escala e a partida sai na hora.

---

## Como o jogo garante partida justa

- **Elencos idênticos para todos:** o universo (16 clubes × 20 jogadores) é gerado
  deterministicamente a partir de uma seed fixa (`lib/engine.ts`), no cliente e no servidor.
- **Tática selada:** a escalação do desafiante é gravada no banco na criação do
  desafio e a API **nunca a devolve ao adversário** enquanto o desafio está pendente.
- **Simulação server-side com seed selada:** o resultado é calculado na rota
  `POST /api/challenges/[id]` usando a seed gerada no envio — o cliente não participa
  do sorteio. Um `UPDATE ... WHERE status='pending'` condicional impede jogar duas vezes.

## Estrutura

```
lib/engine.ts        motor do jogo (universo determinístico + simulação com seed)
lib/auth.ts          NextAuth com provider Google (sessão JWT)
lib/db.ts            @vercel/postgres + schema
app/api/...          rotas: perfil, diretório, desafios (criar/jogar/apagar), setup
app/(páginas)        landing, /perfil, /painel, /desafiar, /desafio/[id]
```

## Ideias de evolução

- Ranking/ELO entre amigos (uma tabela `ratings` e update ao gravar resultado)
- Série melhor-de-N por confronto
- Notificação por email ao receber desafio (Resend tem tier grátis e integra fácil)
- Portar o modo carreira completo (campeonato de 30 rodadas) para dentro do app
