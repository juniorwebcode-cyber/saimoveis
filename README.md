# SARMENTO IMÓVEIS — CRM Imobiliário

Sistema profissional de gestão comercial imobiliária construído com React, TypeScript, Vite, Tailwind CSS, Firebase Authentication e Cloud Firestore.

## Funcionalidades

- **Autenticação e segurança**: Login com Google (pré-configurado), cadastro e login por e-mail/senha, recuperação de senha, sessão persistente e rotas protegidas com isolamento total de dados por usuário (`userId`).
- **Dashboard em tempo real**: 10 indicadores comerciais reais (sem dados fictícios), 5 gráficos interativos, seção **Atenção hoje** e **Atividades recentes**.
- **Funil de vendas Kanban**: 9 etapas personalizáveis com Drag and Drop real (`@dnd-kit/core`), salvamento imediato no Firestore, registro automático na linha do tempo e filtros por temperatura, status, origem e período.
- **Gestão de leads e clientes**: Cadastro completo (dados pessoais, interesse, preferências, qualificação, origem e próximo acompanhamento), edição, exclusão com confirmação, busca e exportação CSV.
- **Perfil individual do cliente**: Visão 360º, troca direta de etapa, botão WhatsApp, tarefas vinculadas, registro de interações (contato, visita, proposta, observação) e linha do tempo cronológica.
- **Tarefas e acompanhamentos**: Filtros por hoje, amanhã, semana, atrasadas e concluídas, alertas visuais e vínculo direto com o histórico do cliente.
- **Relatórios comerciais**: Filtros de período (7d, 30d, 90d, ano e personalizado), gráficos reais e exportação CSV.
- **Configurações**: Perfil do corretor, alternância claro/escuro, cor de destaque e personalização completa das etapas do funil.

## Configuração Firebase (Auto-provisionado)

Este projeto já foi conectado automaticamente ao Firebase:
- **Project ID**: `augmented-cedar-fbpf3`
- **Firestore Database ID**: `ai-studio-06b4a48a-6816-4860-ae1c-c6de41d669f8`
- **Regras de segurança**: implantadas via `firestore.rules`.

### Acesso de Administrador (`suportelucassarmento@gmail.com`)
A conta **`suportelucassarmento@gmail.com`** já está configurada automaticamente como administradora principal em `firestore.rules` e no painel **Administração** (`/admin`).

- **Via Google (já funciona imediatamente)**: clique em **Continuar com Google** na tela de login usando `suportelucassarmento@gmail.com`.
- **Via E-mail e Senha (opcional)**: por segurança, nenhuma senha é armazenada no código. Para ativar, abra o [Firebase Console — Provedores](https://console.firebase.google.com/project/augmented-cedar-fbpf3/authentication/providers), ative **E-mail/senha** e crie o usuário `suportelucassarmento@gmail.com` em **Authentication → Users → Add user** definindo sua senha com segurança.

## Execução local

```bash
npm install
npm run dev
```

## Publicação na Vercel

O projeto já inclui `vercel.json` com rewrites SPA para todas as rotas do React Router.

1. Suba este repositório para o GitHub.
2. Importe o projeto na Vercel (Framework Preset: **Vite**).
3. Comando de build: `npm run build` / Diretório de saída: `dist`.
4. (Opcional) Defina as variáveis `VITE_FIREBASE_*` conforme `.env.example` — se omitidas, o app utiliza automaticamente `/firebase-applet-config.json`.
5. No Firebase Console (**Authentication → Settings → Authorized domains**), adicione o domínio gerado pela Vercel (ex.: `sarmento-imoveis.vercel.app`) para autorizar o login com Google em HTTPS.
