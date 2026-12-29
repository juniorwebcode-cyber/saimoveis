# SA Imóveis — Especificação de Segurança (Payload-First TDD)

## 1. Invariantes de Dados Multi-Tenant
1. Um corretor (`brokerId == ownerUid == request.auth.uid`) nunca pode ler, listar, alterar ou excluir registros privados (`brokers/{otherId}`, `leads` onde `brokerId != uid`, ou rascunhos/ocultos de `properties`, `developments`, `landingPages`).
2. PII (e-mail, telefone privado, WhatsApp não confirmado) existe somente em `brokers/{brokerId}` e `leads/{leadId}`, nunca em `publicBrokers/{brokerId}`.
3. Um corretor nunca pode auto-atribuir `role: 'admin'`, nem alterar seu próprio `status` para `'active'` quando pendente ou suspenso.
4. Slugs de corretores são únicos via `slugIndex/{slug}` e só podem ser alterados pelo próprio dono (ou admin).
5. Leads exigem `lgpdConsent == true` e iniciam obrigatoriamente com `status == 'new'`.
6. Campos imutáveis (`ownerUid`, `brokerId`, `createdAt`) não podem mudar após criação.
7. Timestamps (`createdAt`, `updatedAt`) devem coincidir com `request.time`.
8. Arrays (`features`, `galleryUrls`) possuem teto máximo (`<= 20` e `<= 12`).

## 2. Payloads Adversariais ("Dirty Dozen")
1. **Privilege Escalation**: `brokers/{uid}` create/update com `role: "admin"` ou `status: "active"` em modo manual -> `PERMISSION_DENIED`.
2. **Cross-Tenant Property Hijack**: Corretor A cria `properties/{id}` com `ownerUid: "corretorB"` -> `PERMISSION_DENIED`.
3. **Cross-Tenant Lead Snooping**: Corretor A faz `get`/`list` em `leads` com `brokerId: "corretorB"` -> `PERMISSION_DENIED`.
4. **Shadow Field Injection**: Create em `properties` com campo extra `isVerified: true` -> `PERMISSION_DENIED`.
5. **Email Spoofing Admin**: Token com email de admin mas `email_verified: false` -> `PERMISSION_DENIED`.
6. **ID Poisoning**: Document ID com 500 caracteres ou caracteres inválidos (`../../etc`) -> `PERMISSION_DENIED`.
7. **Missing LGPD Consent**: Create em `leads` com `lgpdConsent: false` -> `PERMISSION_DENIED`.
8. **Fake Lead Initial Status**: Create em `leads` com `status: "qualified"` -> `PERMISSION_DENIED`.
9. **Immutable Timestamp Tampering**: Create/update com `createdAt` ou `updatedAt` diferente de `request.time` -> `PERMISSION_DENIED`.
10. **PII Leak**: Usuário não-dono faz `get` em `brokers/{otherId}` -> `PERMISSION_DENIED`.
11. **Draft Property Exposure**: Visitante anônimo faz `get` em `properties/{id}` com `status: "draft"` ou `"hidden"` -> `PERMISSION_DENIED`.
12. **Array Exhaustion**: Create em `properties` com `features` contendo 50 itens ou `galleryUrls` contendo 30 itens -> `PERMISSION_DENIED`.
