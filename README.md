# OS Manager — sistema de gestão de ordens de serviço

Backend Java 21 / Spring Boot 3.4 com Spring Security, JWT (Auth0), Spring Data JPA, PostgreSQL e Google Calendar API. O diretório `frontend` contém a interface React existente; esta API usa o contrato `/api/os`.

## Requisitos

- JDK 21
- Maven 3.9+
- PostgreSQL 14+

## Configuração e execução local (PowerShell)

Use [backend/.env.example](backend/.env.example) como lista de referência; Spring Boot não carrega arquivos `.env` automaticamente. Defina as variáveis no terminal/IDE antes de iniciar. `JWT_SECRET` deve ter pelo menos 32 bytes UTF-8:

```powershell
$env:DB_URL = "jdbc:postgresql://localhost:5432/osmanager"
$env:DB_USER = "postgres"
$env:DB_PASS = "sua-senha-local"
$env:JWT_SECRET = "use-um-segredo-aleatorio-com-pelo-menos-32-bytes"
$env:UPLOAD_DIR = ".\uploads\evidencias"
$env:PORT = "8080"
$env:BOOTSTRAP_ADMIN_EMAIL = "admin@localhost"
$env:BOOTSTRAP_ADMIN_PASSWORD = "defina-uma-senha-forte-com-12-caracteres"

# Opcional: credenciais do Google Calendar
$env:GOOGLE_CLIENT_ID = ""
$env:GOOGLE_CLIENT_SECRET = ""
$env:GOOGLE_REDIRECT_URI = "http://localhost:5173/google/callback"

cd backend
mvn spring-boot:run
```

O administrador inicial só é criado quando ambas as variáveis `BOOTSTRAP_ADMIN_EMAIL` e `BOOTSTRAP_ADMIN_PASSWORD` forem definidas. O endpoint público de registro sempre cria usuário `TECNICO`; não é possível se auto-registrar como administrador. No perfil local, Hibernate usa `ddl-auto: update`; o Flyway instala o schema inicial em banco vazio.

## Deploy do backend (Render/Railway)

1. Para Render/Railway com Docker, defina `backend` como Root Directory: o [Dockerfile](backend/Dockerfile) compila e testa com Java 21 e executa a aplicação como usuário não-root no perfil `prod`. Sem Docker, use Java 21; build: `mvn -B package`; start: `java -jar target/osmanager-0.0.1-SNAPSHOT.jar`.
2. Defina `SPRING_PROFILES_ACTIVE=prod`. O perfil de produção exige `DB_URL`, `DB_USER`, `DB_PASS` e `JWT_SECRET`; `PORT` é injetada pela plataforma (fallback local: `8080`). A conexão PostgreSQL deve usar as opções TLS exigidas pelo provedor.
3. Configure `UPLOAD_DIR` para um volume persistente gravável pelo usuário `app` montado pelo provedor (por exemplo, `/var/data/evidencias`) ou adote armazenamento de objetos. `./uploads/evidencias` é conveniente localmente, mas os discos de containers comuns são efêmeros: arquivos podem desaparecer em redeploy e não são compartilhados entre instâncias.
4. Configure `CORS_ALLOWED_ORIGINS` com a origem exata da SPA de produção, sem caminho ou barra final, por exemplo `https://seu-projeto.vercel.app`. A API já inclui localhost:5173, localhost:3000 e o padrão `https://*.vercel.app` para previews.
5. Gere `JWT_SECRET` aleatório com pelo menos 32 bytes e defina-o somente nos secrets do provedor. Para iniciar o administrador, defina `BOOTSTRAP_ADMIN_EMAIL` e `BOOTSTRAP_ADMIN_PASSWORD` juntos. Google Calendar é opcional; configure as três variáveis `GOOGLE_*` se for habilitá-lo.

No perfil `prod`, Hibernate usa `ddl-auto: validate` e Flyway executa as migrações em `backend/src/main/resources/db/migration`. Para bancos existentes sem histórico Flyway, faça backup e confira o schema antes do primeiro deploy; a migração inicial não substitui nem altera tabelas já existentes, e `validate` falhará explicitamente se o schema não corresponder às entidades.

## Autenticação

- `POST /api/auth/register` — recebe `{ "nome": "...", "email": "...", "senha": "..." }`; senha entre 12 e 72 caracteres. Cria técnico e retorna JWT.
- `POST /api/auth/login` — recebe `{ "email": "...", "senha": "..." }`; retorna JWT.
- Envie o token nas rotas protegidas usando `Authorization: Bearer <token>`.

## Ordens de serviço e Google Agenda

- `GET /api/os` — página com filtros opcionais `status`, `tecnicoId`, `tipoServico`, `dataInicio` e `dataFim`; técnicos são sempre limitados às próprias OS.
- `GET /api/admin/usuarios/tecnicos?ativo=true` — lista técnicos para atribuição; somente `ROLE_ADMIN`. Aceita também filtros opcionais `nome` e `ativo`.
- `GET /api/usuarios/tecnicos` — endpoint legado de seleção, limitado aos técnicos ativos.
- `POST /api/os` — `ROLE_ADMIN`; cria protocolo único, persiste OS e tenta criar evento na agenda do técnico conectado.
- `PATCH /api/os/{id}/tecnico` — `ROLE_ADMIN`; atribui técnico e cria evento caso a agenda esteja conectada.
- `PATCH /api/os/{id}/status` — `ROLE_ADMIN` ou `ROLE_TECNICO` atribuído; atualiza status. Use `/encerrar` para conclusão.
- `POST /api/admin/usuarios/tecnicos` — `ROLE_ADMIN`; cadastra técnico com senha BCrypt e dados opcionais de matrícula, telefone e região.
- `PATCH /api/admin/usuarios/{id}/status` — `ROLE_ADMIN`; recebe `{ "ativo": true|false }`. Usuários desativados deixam de autenticar, inclusive com JWT já emitido.
- `PATCH /api/admin/usuarios/{id}/perfil` — `ROLE_ADMIN`; recebe `{ "perfil": "ADMIN"|"TECNICO" }`.
- `POST /api/os/{id}/evidencias` — `multipart/form-data` com `file` (JPG, PNG ou WEBP, até 10 MB) e `etapa` (`ANTES`, `DURANTE`, `DEPOIS` ou `ASSINATURA`); `ROLE_ADMIN` ou técnico atribuído.
- `GET /uploads/{nome-do-arquivo}` — serve uma evidência somente ao administrador ou técnico atribuído à OS.
- `GET /api/os/{id}/relatorio-pdf` — gera e baixa o relatório PDF; `ROLE_ADMIN` ou técnico atribuído.
- `POST /api/os/{id}/encerrar` — `ROLE_ADMIN` ou `ROLE_TECNICO` atribuído; recebe os campos comuns `dataInicio`, `dataTermino`, `contatoLocal`, `fotosRegistradas`, `relatorioResumo` e `observacoes`, além do bloco correspondente ao tipo de serviço. A conclusão exige ao menos uma evidência real associada à OS. Os dados completos são armazenados em `dados_baixa_json`; o campo `relatorioTecnico` recebe um resumo legível para PDF e Agenda.
- `GET /api/os/{id}/baixa` — `ROLE_ADMIN`; retorna o resumo e todo o payload estruturado de uma OS concluída.
- `GET /api/google/auth-url` — autenticado; retorna a URL para conectar a agenda da conta Google do usuário.
- `GET /api/google/callback?code=...&state=...` — callback configurado no Google OAuth; troca o código por tokens e os armazena no usuário.

Os tipos de serviço aceitos são `CONSTRUCAO_MDU`, `MANUTENCAO`, `INSTALACAO_CLIENTE`, `ATIVACAO` e `VISTORIA`. A baixa MDU usa `statusCondominio`, `edificacao`, `materiaisUtilizados`, `distribuicaoFibras` e `etiquetas`; instalação/ativação usa `residencialCliente`; vistoria usa `vistoria` e pode incluir também o bloco MDU. A viabilidade da vistoria aceita `VIÁVEL`, `VIÁVEL_COM_ADEQUACAO` ou `INVIÁVEL`. Na inicialização, registros com os nomes antigos de tipos são migrados de forma idempotente para o enum atual.

Para concluir a conexão pela interface local, configure `GOOGLE_REDIRECT_URI` com `http://localhost:5173/google/callback` e registre esse endereço no cliente OAuth do Google. Em produção, use a URL exata da SPA implantada, como `https://seu-projeto.vercel.app/google/callback`. A SPA encaminha o código recebido para `/api/google/callback`. Eventos são omitidos quando o técnico não conectou uma conta Google. Quando há evento, ele dura duas horas e é marcado como concluído na Agenda ao encerrar a OS. O state OAuth tem validade de 10 minutos e uso único; o armazenamento é em memória nesta base e deve ser substituído por armazenamento compartilhado em implantações com múltiplas instâncias.

## Frontend

O frontend usa React, TypeScript, Vite, Tailwind CSS, Axios, React Router e Lucide React. Para o perfil ADMIN estão disponíveis `/admin/dashboard`, `/admin/nova-os` e `/admin/equipe`; o formulário de baixa do técnico muda conforme o tipo de serviço e os detalhes estruturados das OS concluídas podem ser consultados no dashboard:

```powershell
cd frontend
Copy-Item .env.example .env
npm ci
npm run dev
```

Rode `npm test` para verificar os campos adaptativos da baixa e `npm run build` para validar tipos e gerar a versão de produção. Em desenvolvimento, `VITE_API_URL` pode omitir o valor e usa `http://localhost:8080/api`; em produção ele é obrigatório, não aceita localhost e deve apontar para o backend com `/api` (por exemplo, `https://sua-api.onrender.com/api`). O cliente Axios normaliza a barra final, aguarda até 45 segundos e preserva a sessão em erros de rede/timeout; somente HTTP 401 limpa o token.

## Deploy na Vercel

1. Importe o repositório e selecione `frontend` como **Root Directory**.
2. Use framework Vite, build `npm run build` e output `dist`.
3. Em **Settings → Environment Variables**, defina `VITE_API_URL=https://sua-api.onrender.com/api` para Production e Preview conforme os backends disponíveis. Como a variável é incorporada no build Vite, faça um novo deploy após alterá-la.
4. O arquivo [frontend/vercel.json](frontend/vercel.json) reescreve rotas SPA para `index.html`, permitindo recarregar `/admin/equipe`, `/tecnico/agenda` e outras rotas diretamente.

### Google Cloud Console

No OAuth Client ID do tipo **Web application**, adicione:

- **Authorized JavaScript origins**: `http://localhost:5173` para desenvolvimento e a origem exata da SPA, por exemplo `https://seu-projeto.vercel.app`.
- **Authorized redirect URIs**: `http://localhost:5173/google/callback` e `https://seu-projeto.vercel.app/google/callback` (dev e produção). O valor configurado em `GOOGLE_REDIRECT_URI` deve corresponder exatamente a um desses URIs.

Cadastre `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` e `GOOGLE_REDIRECT_URI` como secrets no host do backend. Não coloque o client secret no frontend nem no GitHub.

## Dependências de integração incluídas

O Maven inclui Google Calendar API, Google OAuth2, OpenPDF, Flyway e `webp-imageio` para incorporar evidências WEBP no PDF. Evidências são armazenadas em `./uploads/evidencias` por padrão; personalize com `UPLOAD_DIR`. Arquivos `.env`, chaves, `target/`, `node_modules/`, `dist/` e uploads estão ignorados pelo Git. Versionar apenas os modelos `.env.example`, nunca valores reais.
