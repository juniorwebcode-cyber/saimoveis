# SA Imóveis — Plataforma Imobiliária Multi-Tenant

Plataforma imobiliária completa para imóveis de **baixo, médio e alto padrão**, em tema claro azul e branco, com logo exclusiva transparente, assistente virtual humanizada (**Sofia Andrade**), botões arredondados com efeitos suaves, painel isolado por corretor, estúdio de marca d'água via Canvas, simulador SAC/PRICE e geração automática de site individual (`/corretor/[slug]`).

## Arquitetura Provisionada (Firebase)
- **Projeto Firebase:** autoconfigurado em `firebase-applet-config.json` (projeto isolado `intrepid-artwork-k7jcg`).
- **Banco de dados:** Cloud Firestore Enterprise (`firestoreDatabaseId` explícito).
- **Regras de segurança:** `firestore.rules` validadas com ESLint e publicadas. O acesso administrativo exige `email_verified == true`.
- **Autenticação:** E-mail e senha (`createUserWithEmailAndPassword` / `signInWithEmailAndPassword` / recuperação de senha) + Google Sign-In.
- **Mídia:** Firebase Storage resumível (`tenants/{brokerId}/...`) com progresso em tempo real.

## Deploy Automático na Vercel (Zero variáveis obrigatórias)
O arquivo `firebase-applet-config.json` já é empacotado automaticamente no build Vite, e o `vercel.json` já inclui as regras de roteamento SPA e cabeçalhos de segurança. Basta importar o repositório na Vercel e publicar.

### Ativação única no Firebase Console
1. Para o login por **e-mail e senha**: em **Firebase Console → Authentication → Sign-in method**, ative o provedor **E-mail/senha**.
2. Após publicar na Vercel: em **Authentication → Settings → Authorized domains**, adicione o domínio gerado pela Vercel (ex.: `sua-app.vercel.app`) para que Google Login e links de verificação de e-mail funcionem nele.
