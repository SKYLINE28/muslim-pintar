## Summary

<!-- Briefly describe what this PR changes and why. -->

Related issue: #

## Type of Change

- [ ] Bug fix
- [ ] New feature
- [ ] Localization / translation (`id`, `en`, `fr`, `de`, or other)
- [ ] Documentation / CI / tooling
- [ ] Refactor / accessibility improvement

## Clean-Room & Privacy Checklist

- [ ] Zero ads, analytics, trackers, or mandatory login flows added
- [ ] Zero secrets, API keys, keystores, or `.env` files committed
- [ ] Zero proprietary code, branding, screenshots, or unattributed third-party assets added
- [ ] Arabic Qur'an text remains verbatim and unmodified (if touched)
- [ ] Third-party notices updated in `THIRD_PARTY_NOTICES.md` (if new dataset, API, or library added)

## Verification

Run these locally before marking ready:

- [ ] `npm run typecheck`
- [ ] `npm run test`
- [ ] `npm run build`
- [ ] `npm run db:verify` *(if `migrations/` or `scripts/` changed)*
- [ ] `python .agents/skills/replica-brand/sweep.py . --config replica/brand.json` reports `Clean.` *(if local tooling is available)*
- [ ] `python .agents/skills/replica-design/contrast.py src/styles/tokens.json` reports `0 failing AA` *(if design tokens changed and local tooling is available)*

## Screenshots (UI changes)

<!-- Attach Light / Night / High-Contrast screenshots if relevant. -->
