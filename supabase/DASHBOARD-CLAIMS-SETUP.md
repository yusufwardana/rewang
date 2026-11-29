# Dashboard claim and consent fixes

This work addresses three high-priority issues:

1. Bulk consent uploads are retained whenever an RPC outcome is uncertain. Automatic cleanup is allowed only when every publish attempt returned a known definitive rejection (22023, P0002, or 42501). After an uncertain outcome, reload the worker list and verify consent status before retrying.
2. A buyer claim draft stays in the form while the request is pending or fails. It is cleared only after a successful submission.
3. Admin claims use separate pending and history views with cursor pagination. The new RPC orders by timestamp plus ID, uses bounded page sizes, checks the admin app_metadata role, and is executable only by authenticated users. The previous RPC remains available for older clients.

The remaining dashboard audit fixes are in `20261129113135_dashboard_audit_remaining.sql` and the frontend changes: profile edits carry the municipality with the district; admin registration cards expose contact and profile details plus short-lived signed links for private documents; buyer totals use full-history aggregates; buyer and admin histories can page through all rows; request failures keep prior data and show errors; role lookup failures no longer offer a permanent role choice; and dashboard navigation and narrow layouts support keyboard and mobile use.

## Local verification

Run the frontend checks from the repository root:

~~~powershell
node --test tests/*.test.cjs
node node_modules/typescript/bin/tsc -b
node node_modules/vite/bin/vite.js build
~~~

The SQL test sequence requires a disposable, isolated PostgreSQL database. It must not target the linked Supabase application project:

~~~powershell
psql -v ON_ERROR_STOP=1 -d rewang_claims_test -f tests/sql/claims-schema-fixture.sql
psql -v ON_ERROR_STOP=1 -d rewang_claims_test -f supabase/migrations/20261129073000_admin_claim_list_user_worker.sql
psql -v ON_ERROR_STOP=1 -d rewang_claims_test -f supabase/migrations/20261129092800_dashboard_claims_cursor_pagination.sql
psql -v ON_ERROR_STOP=1 -d rewang_claims_test -f tests/sql/admin-claims-pagination.sql
~~~

The fixture rejects non-empty join tables and the SQL assertions roll back their data. Do not run the fixture against an application database.

## Applying the migration

The migrations are local and were not deployed remotely. Apply them in timestamp order through the project migration workflow in a local or staging environment first. `20261129113135_dashboard_audit_remaining.sql` expects the full application schema and must not be run against the claims-only fixture database. Verify the new RPCs as admin, buyer and non-admin, inspect private registration links, and test terminal pages and history before publishing the frontend that calls them.
