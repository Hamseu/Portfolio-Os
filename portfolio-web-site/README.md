# Portfolio OS

Private English, Russian and Kazakh CV for a shared reviewer account. Angular 21, strict TypeScript, Angular Router, locally compiled Bootstrap grid/utilities and custom retro-terminal CSS. PHP authenticates against MySQL using PDO; no Node process runs on the production host.

## Local setup

Use a Node version supported by Angular 21 (e.g. Node 22.12+), npm, PHP 8 with pdo_mysql, and MySQL or MariaDB. From this directory:

1. Run `npm ci`.
2. Create a new empty local database with utf8mb4. Import [the schema](PHPPlace/private/schema.sql). Do **not** execute it over an existing installation. For an existing `usered` table, first inspect ID, NAME, PASSWORD and role; PASSWORD must hold a PHP password hash, not plaintext. The two supporting tables must use InnoDB.
3. Copy [the example](PHPPlace/private/config.example.php) to `PHPPlace/private/config.php` (Git-ignored). Enter the real server-side connection values, designated account ID, approved lifetime in seconds and sliding/fixed setting. A zero lifetime deliberately disables login. No default account or password is shipped.
4. Provision only the designated account. On a trusted local machine, [the CLI helper](PHPPlace/private/provision.php) reads the password from stdin and inserts a hash without overwriting an existing account. For example in Bash: `read -rs secret; printf '%s' "$secret" | php PHPPlace/private/provision.php reviewer; unset secret`. Use a **fresh** secret, not the one in the design document. If the hosted database is accessible only from its control panel, generate a hash locally using hidden input piped to `php -r 'echo password_hash(stream_get_contents(STDIN), PASSWORD_DEFAULT);'`, then use the private database administration interface to insert the ID, name, generated hash and viewer role. Never upload provisioning tools or create a public setup endpoint.
5. In one terminal: `php -S 127.0.0.1:8000 PHPPlace/dev-router.php`. In another: `npm start`. Open the Angular development URL; the configured proxy sends /api requests to PHP. Do not expose the development servers to the Internet.

## Content, routes and design

- [Angular UI](src/app/) implements Home, About, Education and Projects with guarded routes, side navigation, top-right language controls and reduced-motion CSS. The public login page contains no identity information.
- [Private resources](PHPPlace/private/) contain the original supplied material, three localized page dictionaries and protected illustrations. Edit en.json, ru.json and kz.json together. Each page has a title, sections and translated image description. Do not add personal content to Angular source, public assets or public interface translations. Kazakh uses resource key kz and HTML language tag kk.
- [API](PHPPlace/api/index.php) verifies authorization independently for every protected request. Images are fetched using the bearer header and displayed using temporary object URLs. A language switch does not replace the Angular application.
- [Public assets](public/) are separate from the source materials. Angular's build copies only the route fallback configuration. Never publish the parent workspace, design document, private JSON, original photos, configuration or SQL files under the web root.

## Session and privacy

Tokens exist only in tab memory. A full reload, new tab or ordinary close/reopen requires login. Logout removes private UI state, redirects Home and asks PHP to revoke the token. If revocation fails, the client warns the user; server expiry remains the backstop. Closing a tab is not a reliable server logout, and browser restoration behavior varies. Sliding expiry, if selected, is extended by authenticated API requests, not by background polling. Configure the owner-approved lifetime before use. Changing the password alone does not revoke previously issued tokens.

MySQL stores only token digests and expiry, the predefined account and a single shared login-attempt counter. Ten failed logins within five minutes temporarily lock the shared gate; this prevents collecting visitor identifiers but a visitor can temporarily lock out other reviewers. Authentication and content responses are not cacheable. There are no analytics, CDNs or external translation services. Authorized viewers can still copy material; hosting providers may retain operational logs.

## Checks

- `npm test -- --watch=false` — Angular/Vitest route, session, login-failure and language regressions.
- `npm run build` — Angular production compile and bundle budgets.
- `npx --no-install tsc --noEmit -p tsconfig.app.json` — strict TypeScript check. No lint script is configured.
- `php -l <file>` for each PHP file.
- [HTTP integration check](PHPPlace/tests/api.mjs) — T01/T03/T06/T07, actual database, no browser mocks. Create a **fresh empty loopback-only** database named e.g. cv_test_portfolio; set CV_TEST_DB, CV_TEST_PORT, CV_TEST_USER and CV_TEST_DB_PASSWORD for that isolated instance. Set CV_DEV_PRIVATE to a new empty temporary directory outside the web root. Run `php PHPPlace/tests/fixture.php`, then `php -S 127.0.0.1:18044 PHPPlace/dev-router.php` with that environment. Run `node PHPPlace/tests/api.mjs`. The fixture uses fictional text, synthetic images and a three-second fixed lifetime; the last check intentionally locks the test gate for five minutes.
- [Browser check](PHPPlace/tests/browser.mjs) — T02/T04–T06/T08–T11/T14. Use the fixture above with its **test-only** lifetime increased to 600 seconds; wait for the test lockout to expire. With CV_DEV_PRIVATE still set and the production Angular build ready, run `php -S 127.0.0.1:18045 -t dist/portfolio-web-site/browser PHPPlace/tests/browser-router.php`. Launch a separate headless Edge/Chromium profile with remote debugging bound to 127.0.0.1 port 19242. Run `node PHPPlace/tests/browser.mjs` with Node 22+. Stop both test servers and the isolated browser afterwards.
- Manual T10/T12/T13/T15: test all three languages using keyboard only, inspect focus and screen-reader names/announcements, enable reduced motion and verify navigation remains usable. Stop the **local test** database to check generic translated errors. Use DevTools Network/Performance to check requests and Core Web Vitals under representative network/device conditions. Local click-to-render measurements are not field INP, LCP or CLS.

## InfinityFree deployment (not performed)

First confirm the specific account supports PHP 8, pdo_mysql, HTTPS, InnoDB transactions, Authorization-header forwarding, Apache rewrite rules and PHP reads from a private sibling of the document root. Use the exact host, database and username from its control panel. Do not infer a hostname from the site URL. If private sibling storage is disallowed, stop before uploading private files: a different layout needs verified direct-access denial.

After owner authorization, build locally and copy **only the contents** of dist/portfolio-web-site/browser into the HTTPS document root (typically htdocs), including .htaccess. Copy PHPPlace/api/index.php as htdocs/api/index.php. Place config.php, en.json, ru.json, kz.json and the referenced media folders under **cv-private beside htdocs**, not inside it. No original text sources, development helpers or tests need deploying. Configure the database privately and restrict runtime privileges to account SELECT, session SELECT/INSERT/UPDATE/DELETE, and rate-gate SELECT/UPDATE as the provider permits. Require HTTPS at the host. Do not deploy hash routing as a workaround without approval.

Verify on the actual host: direct /education opens public Home when logged out, static assets and /api bypass SPA fallback, an anonymous media request returns 401, and obsolete public material paths cannot return files. Confirm correct/incorrect login, MySQL credential lookup, all three languages, authorization-header forwarding, expiry and logout/replay rejection. Inspect browser network requests and private file denial. **AC2 is not verified on InfinityFree until this succeeds there.**