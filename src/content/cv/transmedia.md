---
role: "Senior Software Engineer"
company: "Transmedia"
type: contract
start: "2026-04"
note: "Works on ProPDF, a PDF product sold as a service. Alongside the Fidenz job."
order: 1
---

- Built ProPDF's multi-tenant SaaS layer: WorkOS auth with one organization per workspace, OIDC-verified tokens, permission-based roles, team invitations, and REST-served plan limits on conversion and editor endpoints.
- Set up Stripe seat billing with graduated pricing, proration and seat counts reconciled from webhooks.
- Shipped the PDF Reader end to end: streamed search, annotations with incremental saves, virtualized pages without a file-size limit, password-protected PDFs, mobile, and all 33 locales.
- Ran a frontend performance pass with lazy hydration, deferred analytics and bundle-size tooling, then fixed a production build that ran out of memory in CI.
- Delivered PDF Maker and workspace analytics, with outbox and Azure Service Bus reliability fixes and data that expires after 100 days.
- Lead architecture and stack decisions: turned the reverse proxy into an API gateway, built tooling that seeds Stripe plans, WorkOS roles and MongoDB indexes, and set up Claude Code.
