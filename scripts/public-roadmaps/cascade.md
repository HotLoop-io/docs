Cascade is workflow automation for the plant, in one binary. Everything here is free, with no paid tier and no license check anywhere in the code. Everything under Shipped is in Cascade today. Next is what each item will do when it lands.

## Shipped

- **The engine.** Durable executions, a Postgres queue and workers, expressions, a Code step in its own jail, a credential vault with OAuth2, webhooks, schedules, and MQTT triggers.
- **Identity and governance.** Users with enforced MFA, OIDC, SAML, LDAP and Active Directory, SCIM, custom roles, projects and RBAC, audit, version history, external secrets, log streaming, variables, folders, insights, and execution redaction policies.
- **The editor in 14 languages.** English, Spanish, French, Italian, German, Norwegian Bokmål, Bulgarian, Greek, Korean, Japanese, Vietnamese, Hindi, Simplified Chinese, and Arabic, with Arabic laid out right to left. Dates, numbers, and durations follow the language.
- **An MCP server.** An agent works Cascade from outside, with tools for the editor's screens and for deleting a person.
- **Forms with human approval.** An Ask for approval step stops a run and asks a person on a phone, then carries on from Approved or Rejected with who answered, when, and what they said.
- **Git, environments, and protected instances.** A project's workflows live in a Git repository, one file each. Push and pull from a screen, the API, or MCP, and a protected instance takes its workflows only from Git.
- **Connectors as files.** Describe any web API in one file and every call becomes a step, with the tools to write, try, publish, and install one.
- **AI steps.** Ask a model and Run an agent, on your own model, local or hosted with your key.
- **Scale.** A webhook role, a concurrency limit per workflow, and many mains against one database that fire every scheduled slot exactly once.
- **A new editor.** Rewritten in Astro with Svelte islands, embedded in the one binary, in HotLoop's colors and your system's light or dark.

## Next

- **A workflow builder on your own model.** Describe a workflow in plain words and have your own model build it, with nothing hosted.
