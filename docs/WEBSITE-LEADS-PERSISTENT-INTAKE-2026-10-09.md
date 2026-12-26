# HMATIAS — registo persistente de pedidos do website (09/10/2026)

## Objetivo e estado
Implementar uma via segura de registo dos formulários institucionais sem depender exclusivamente do WhatsApp. O fluxo utiliza a **infraestrutura já operativa** do Worker/D1 Source AO, mas guarda leads em `website_leads`, separados dos RFQs de procurement.

**Estado inicial: bloqueado por feature flag** `WEBSITE_LEAD_INTAKE_ENABLED` (ausente ou diferente de `true`). Nunca publicar como operante apenas por passar num PR.

## Fluxo
1. Formulários de contacto, Business Services e agendamento (PT/EN) consultam `GET /api/website-leads/config`. Sem sinal de backend pronto, mantêm a experiência atual WhatsApp/e-mail.
2. Quando a flag é ativada e os pré-requisitos verificados, o browser mostra consentimento e aceita submissão por `POST /api/website-leads`, com limite de 4 tentativas/10 min/identificador anónimo.
3. O servidor exige domínio autorizado, JSON com campos de tamanho limitado, identificador aleatório e consentimento explícito. Deteta honeypot, valida contacto e usa hash de nonce para idempotência.
4. Dados pessoais são encriptados em D1 antes da gravação. A referência `HM-AAAAMMDD-XXXXXXXX` significa **persistência confirmada**, não e-mail enviado.
5. Pessoal autenticado consulta `/source-ao/website-leads.html`, pode abrir detalhes e atualizar estado (recebido/em análise/respondido/encerrado). A credencial existe apenas em memória de sessão.
6. O cron envia alertas internos via Zoho Mail **apenas quando** as credenciais do Worker estão configuradas. Regista `accepted` somente após aceitação HTTP do provedor, sem afirmar entrega na caixa. Em falhas mantém `pending` e faz retry com backoff.
7. Dados operacionais expiram após no máximo 180 dias, via rotina diária, exceto outros registos conservados por obrigações legais fora desta tabela.

## URLs e fronteiras
- Público: `GET /api/website-leads/config`, `OPTIONS /api/website-leads`, `POST /api/website-leads`.
- Protegido: `GET /api/admin/website-leads`, `GET /api/admin/website-leads/:id`, `POST /api/admin/website-leads/:id/status`.
- Painel interno operacional: `https://source-ao-api.matias500-mhf.workers.dev/internal/website-leads` (servido pelo Worker, noindex e sem quaisquer dados antes da autenticação).
- O ficheiro fonte `/source-ao/website-leads.html` é excluído do artefacto público GitHub Pages; não é uma ligação pública de consulta.
- Nenhum dos endpoints expõe API keys ou dados pessoais sem autenticação administrativa.

## Validações obrigatórias antes da ativação
- [ ] CI verde: `npm run check` no backend, `website-leads.test.mjs`, validação das páginas PT/EN e JavaScript raiz.
- [ ] Aplicar a migração D1 `0026_website_leads.sql` e verificar tabela/índices, sem tocar nas tabelas de RFQ.
- [ ] Atualizar política de privacidade e consentimento nos dois idiomas.
- [ ] Confirmar que a lista privada abre somente com token válido e que nenhum contacto aparece em respostas públicas ou logs.
- [ ] Fazer POST de teste autorizado no staging, repetir a mesma submissão e confirmar mesma referência. Alterar payload com o mesmo nonce deve falhar HTTP 409.
- [ ] Simular desconexão, timeout, endereço externo e rate-limit: nenhuma interface deverá afirmar que o pedido foi recebido sem confirmação da D1.
- [ ] Inspecionar layout e acessibilidade em Android/iPhone/desktop e confirmar que WhatsApp e e-mail continuam utilizáveis.
- [ ] Validar aceitação Zoho Mail, receção no email oficial, reprocessamento sem duplicados e despacho do responsável comercial.
- [ ] **Só então** definir `WEBSITE_LEAD_INTAKE_ENABLED=true` na configuração do Worker de produção, mantendo limite de rate e monitorização.

## Distinção operacional
Pedidos recebidos em D1 ≠ notificações aceites pela Zoho Mail ≠ mensagens entregues ≠ propostas emitidas ≠ contratos fechados.

A integração com HubSpot será uma fase seguinte. Não criar um CRM fictício nem deixar a ausência de HubSpot bloquear a persistência interna de leads.


## Configuração Zoho Mail — PR #327

A notificação interna dos formulários institucionais utiliza a API REST oficial do Zoho Mail. O Worker obtém um access token através do refresh token OAuth e envia a mensagem com o endpoint `POST /api/accounts/{accountId}/messages`. A caixa de destino única é `geral@comercialhmatiasps.com`, incluindo pedidos Supply/Procurement.

Configurar primeiro no Worker isolado `source-ao-api-staging`:
- Secrets: `ZOHO_CLIENT_ID`, `ZOHO_CLIENT_SECRET`, `ZOHO_REFRESH_TOKEN`.
- Variables: `ZOHO_ACCOUNT_ID`, `ZOHO_ACCOUNTS_BASE_URL`, `ZOHO_MAIL_API_BASE_URL`, `SOURCE_AO_ALERT_FROM=geral@comercialhmatiasps.com`, `SOURCE_AO_ALERT_TO=geral@comercialhmatiasps.com`.
- Os dois URLs Zoho têm de pertencer ao mesmo centro de dados (por exemplo `https://accounts.zoho.eu` e `https://mail.zoho.eu`). Não usar valores de centros de dados diferentes.
- OAuth scopes mínimos: `ZohoMail.accounts.READ` (para obter o accountId) e `ZohoMail.messages.CREATE` (para enviar notificações). A implementação actual envia a notificação interna para a caixa geral; não envia ainda uma cópia automática ao cliente. O refresh token deve ser criado com acesso offline e guardado apenas como secret no Cloudflare.
- O remetente tem de ser a caixa autenticada ou um endereço autorizado nessa conta Zoho.

O envio continua bloqueado enquanto faltar qualquer variável, segredo, D1 ou chave de encriptação. A aceitação HTTP do Zoho é registada como aceite pelo fornecedor; não equivale a confirmação de entrega na caixa. A ativação da feature flag de captação continua separada e exige os testes de staging e a revisão da política de privacidade.

## OAuth e ligação Cloudflare — staging PR #327

Centro de dados confirmado: US `.com`.
- OAuth: `https://accounts.zoho.com`
- Mail API: `https://mail.zoho.com`
- From/To: `geral@comercialhmatiasps.com`

### Criar credenciais OAuth
1. Entrar em [Zoho API Console](https://api-console.zoho.com/) com a conta que controla a caixa geral.
2. Criar um **Self Client** (não usar Client Credentials, porque esse fluxo não fornece refresh token).
3. Na área de geração de código, solicitar um código com os scopes mínimos `ZohoMail.accounts.READ,ZohoMail.messages.CREATE`, duração curta (o padrão documentado é 3 minutos; usar o menor prazo disponível) e finalidade `HMATIAS website lead notifications`.
4. Trocar o código uma única vez por tokens em `POST https://accounts.zoho.com/oauth/v2/token`, com `grant_type=authorization_code`, `client_id`, `client_secret` e `code`. O endpoint de renovação usa `grant_type=refresh_token` e os parâmetros OAuth no pedido POST, conforme a documentação do Zoho. Guardar o refresh token; não publicar nem enviar credenciais em chats ou commits.
5. Usar o access token temporário para consultar `GET https://mail.zoho.com/api/accounts` e identificar o `accountId` associado à caixa `geral@comercialhmatiasps.com`. Não assumir nem reutilizar IDs de teste.

### Ligar ao Worker Cloudflare isolado
No GitHub: **Settings → Environments → source-ao-staging**:
- Secrets: `ZOHO_CLIENT_ID`, `ZOHO_CLIENT_SECRET`, `ZOHO_REFRESH_TOKEN`.
- Variable: `ZOHO_ACCOUNT_ID` (o ID numérico da caixa geral).

O workflow `Source AO Staging Deploy`, executado manualmente na branch `qa-base/hmatias-astro-20261111` com a confirmação `DEPLOY-STAGING-QA`, instala esses três secrets no Worker `source-ao-api-staging` via Wrangler. O ficheiro de configuração temporário injeta o account ID, os URLs .com e os endereços From/To. A verificação de nomes confirma a presença dos secrets sem ler ou imprimir os seus valores.

**Limite de segurança:** esta integração prepara apenas staging. Não altera o Worker `source-ao-api` de produção, não activa formulários no domínio oficial e não envia emails de teste automaticamente. Após o deploy de staging, executar um teste controlado de entrega antes de considerar a integração validada.
