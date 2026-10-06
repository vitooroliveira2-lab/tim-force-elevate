<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

## Architecture rules
- Business data access uses the browser Supabase client with RLS; multi-row contact registration uses the security-invoker register_contact RPC. Why: keeps role/store permissions and atomic saves in the database.
- Ordinary activity points are awarded only by the `award_points` trigger on `activities` using `scoring_rules`; the client never writes `points`. Why: prevents point tampering.
- Referral-sale bonuses are awarded by an activities trigger using the indication scoring rule after verifying follow-up and sale rows. Why: bonus amounts remain server-controlled and configurable.
- All lead, quick-contact, follow-up and after-sale entry points share ContactForm. Why: fields, validation and outcomes stay consistent.
- Cross-seller aggregates (ranking, challenge progress) go through security-definer RPCs (`team_ranking`, `challenge_progress`). Why: sellers can't read other sellers' raw rows.
- Roles live in `user_roles`; manager-like roles are checked via `is_manager()`. Why: avoids privilege escalation.
- All app screens live under `src/routes/_authenticated/` wrapped by `AppShell`; quick-action dialogs come from `ActionsProvider` (`useActions`). Why: one place for nav and activity logging.
- Mission periods are stored on `missions.frequency` and progress is counted from seller activities in calendar day/week/month windows. Why: keeps progress aligned with the mission's displayed period.
- Customer CPF is optional and stored only on RLS-protected `customers` rows, never on activity logs. Why: keep sensitive identity data scoped to the customer's owner.
- Entry is a name picker: `quickLogin` server fn signs in fixed per-person accounts (passwords derived from QUICK_LOGIN_SECRET; admin gated by ADMIN_PIN, timing-safe). Why: no typing for sellers while keeping RLS sessions.
