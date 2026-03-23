# Sistema de Carrossel de Fotos

Sistema completo para rodar no VSCode com:

- painel administrativo com login
- upload de até 50 fotos por envio
- suporte mínimo a 50 fotos no sistema
- gerenciamento do tempo de exibição por foto
- tempo configurável entre 5 e 30 segundos
- ativar, desativar, excluir e reordenar fotos
- tela exclusiva para TV remota

## Tecnologias

- Node.js
- Express
- SQLite
- HTML, CSS e JavaScript
- Multer para upload
- express-session para autenticação

## Requisitos

- Node.js 18 ou superior
- VSCode

## Como rodar

### 1. Abra a pasta no VSCode

### 2. Crie o arquivo `.env`
Copie o `.env.example` e renomeie para `.env`.

Exemplo:

```env
PORT=3000
SESSION_SECRET=troque-esta-chave
ADMIN_EMAIL=admin@admin.com
ADMIN_PASSWORD=admin123
BASE_URL=http://localhost:3000
```

### 3. Instale as dependências

```bash
npm install
```

### 4. Inicie o sistema

```bash
npm run dev
```

## URLs

Painel administrativo:

```text
http://localhost:3000/admin
```

Player da TV:

```text
http://localhost:3000/tv
```

## Login padrão

- E-mail: `admin@admin.com`
- Senha: `admin123`

Você pode alterar no arquivo `.env`.

## O que dá para fazer

### No painel
- fazer upload das fotos do computador
- gerenciar título da foto
- definir o tempo individual de cada imagem
- ativar ou desativar a foto
- mudar a ordem usando os botões subir e descer
- excluir fotos

### Na TV
- abrir o link `/tv`
- deixar em tela cheia
- o sistema recarrega a lista a cada 15 segundos
- as imagens trocam conforme o tempo definido em cada foto

## Observação importante para TV a quilômetros de distância

Para funcionar fora da sua rede local, você precisa publicar esse sistema em um servidor online, por exemplo:

- VPS
- Render
- Railway
- hospedagem Node.js

Quando publicar, troque o `BASE_URL` para o domínio final, por exemplo:

```env
BASE_URL=https://seudominio.com
```

## Estrutura do projeto

```text
photo-carousel-system/
├── public/
│   ├── admin.html
│   ├── admin.js
│   ├── styles.css
│   ├── tv.html
│   └── tv.js
├── uploads/
├── .env.example
├── .gitignore
├── package.json
├── README.md
└── server.js
```

## Melhorias futuras sugeridas

- upload por celular diretamente com câmera
- múltiplas TVs com links separados
- agendamento por horário e data
- transições animadas
- monitoramento online/offline da TV
- armazenamento em nuvem
- painel em React
- backend com PostgreSQL

