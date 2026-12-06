# AGENTS.md

## 1. Project overview

Build and maintain a private, multilingual personal portfolio website for potential employers, professors and supervisors. The website must be creative, professional, accessible, responsive and secure.

The portfolio presents the owner's university, education, hobbies, studies, skills, goals and projects. Do not invent personal facts or include sensitive private information such as age, phone numbers, residential addresses or identification numbers. Use clearly marked placeholders until the owner supplies approved content.

Access is restricted to one predefined shared account. Do not implement public registration, multiple-user management, social login or password recovery unless explicitly requested.

## 2. Technology stack and deployment

- Frontend: Angular, TypeScript, Angular Router.
- Styling: Bootstrap CSS and local custom styles (SCSS or CSS, following the existing project).
- Backend: PHP, providing a minimal same-origin API for authentication and protected content.
- Database: MySQL on InfinityFree.
- Hosting: InfinityFree; deploy the compiled Angular application and PHP API on the same HTTPS origin.
- Localization: English (`en`), Russian (`ru`) and Kazakh (`kz`), using local translation resources.
- Testing: use the test runner already configured in the repository; if none exists, establish a minimal Angular-compatible test setup and document its commands.

Angular and Bootstrap alone cannot securely authenticate against MySQL. All database communication must occur through PHP on the server. Never connect to MySQL from Angular or expose database configuration to the browser.

Before implementing hosting-specific features, verify compatibility with the actual InfinityFree account and its PHP/MySQL configuration. Do not assume Node.js server hosting, shell access, background workers or server-side Angular rendering are available in production.

## 3. Acceptance criteria (source of truth)

| ID | Requirement | Verification |
| --- | --- | --- |
| AC1 | Authenticate using one predefined user account. | Valid credentials succeed; invalid credentials fail; no public registration. |
| AC2 | Establish a server-side connection to InfinityFree MySQL. | PHP integration test verifies connectivity and credential lookup; deployment configuration remains private. |
| AC3 | Keep authentication active during normal in-app use; do not persist it after closing the tab. | Navigate and change languages without logging out; a newly opened tab requires login. No persistent browser authentication storage. |
| AC4 | Implement Home, About Me, Education and Projects. | All four pages render the relevant approved content after authentication. |
| AC5 | Use Angular `routerLink` for internal page navigation. | Navigation works without full page reloads. |
| AC6 | Avoid unnecessary external requests and external information collection/storage. | Network inspection confirms only necessary same-origin application requests; server connects to the configured database. |
| AC7 | Restrict information and protected routes to authenticated users; unauthorized visitors remain on Home. | Direct navigation and direct API access without authorization cannot expose protected content. |
| AC8 | Do not transmit portfolio or visitor information to external services. | No analytics, tracking, external translation, third-party telemetry or unintended outbound requests. |
| AC9 | Make transitions between pages smooth and animated. | In-app transitions work without blocking interactions and respect reduced-motion settings. |
| AC10 | Implement GUI as separate, reusable blocks/components. | Component structure is modular and responsibilities are clear. |
| AC11 | Keep text readable, visually distinct and accessible. | Contrast, typography, labels and keyboard focus are checked. |
| AC12 | Apply a dark color palette with green accents. | Consistent theme across all pages and supported states. |
| AC13 | Support Russian, English and Kazakh. | All visible content and UI messages are available in all three languages. |
| AC14 | Avoid slow, laggy or abrupt behavior. | Test navigation, loading states and animation responsiveness; report measured results where possible. |
| AC15 | Adapt to tablets, smartphones and desktop browsers. | Check representative mobile, tablet and desktop viewports for overflow and usability. |

Additional initial requirements: meaningful alternative text, privacy-safe portfolio content, professional creative presentation, and accessibility for authorized visitors using assistive technology.

Do not change the meaning of an acceptance criterion without the owner's approval. If requirements conflict or cannot be satisfied on the hosting platform, report the issue and propose the smallest viable change.

## 4. User stories and traceability

| Story | Goal | Related ACs |
| --- | --- | --- |
| US1 | Secure authentication | AC1, AC2, AC3, AC7, AC8 |
| US2 | Access control and privacy | AC6, AC7, AC8 |
| US3 | Portfolio content and navigation | AC4, AC5, AC7, AC9 |
| US4 | Multilingual support | AC6, AC8, AC13, AC14 |
| US5 | Visual design and interface | AC9, AC10, AC11, AC12, AC14 |
| US6 | Accessibility and responsive design | AC10, AC11, AC15; initial accessibility requirements |
| US7 | Performance and data management | AC2, AC6, AC8, AC14 |

Link implementation decisions, tests and bug reports to relevant AC and US identifiers.

## 5. Architecture and engineering rules

Inspect the existing repository before making changes. Preserve its working structure and conventions. The following layout is a suggested starting point, not a requirement to restructure an existing project:

```text
Software Design/
AGENTS.md
portfolio-web-site/
  
  README.md
  .vscode/
                                 node_modules/
                                 PHPPlace/      #Where php code is located, including server
                                 public/
                                              AboutMeFiles/
                                              EducationFiles/
                                              eng/
                                                      AboutMePage/
                                                      HomePage/
                                                      EducationPage/
                                                      ProjectsPage/
                                              HomepageFiles/
                                              kz/
                                                     AboutMePage/
                                                     HomePage/
                                                     EducationPage/
                                                     ProjectsPage/
                                               ProjectFiles/
                                               ru/
                                                     AboutMePage/
                                                     HomePage/
                                                     EducationPage/
                                                     ProjectsPage/
                                 Src/
                                      App/ 
                                            PHPservice/
                                            Comp1/
                                            
                                             ….
                                            Compn/

```

The repository layout is not the production document root. During deployment, keep private PHP configuration and protected content outside the public document root wherever supported. If hosting constraints require another arrangement, enforce and verify server-level denial of direct access. Never publish private source/config files, database dumps or protected assets.

- Use TypeScript strict typing; avoid `any` unless justified.
- Prefer small components, pure helper functions and services with clear responsibilities.
- Keep templates focused on presentation; move business logic into services or appropriate backend modules.
- Use dependency injection and Angular Router conventions already used by the project.
- Prefer built-in framework functionality over additional dependencies.
- Avoid unnecessary abstractions, duplicate code and unrelated refactoring.
- Use `routerLink` / `routerLinkActive` for internal navigation; programmatic Router navigation is permitted for guards and authentication redirects.
- Use lazy-loaded feature routes where beneficial, but never treat lazy loading as a security boundary.
- Do not add backend frameworks, cloud services, admin panels or new features outside the agreed scope without approval.

## 6. Authentication and authorization (AC1–AC3, AC7, AC8)

### Authentication flow

1. An unauthenticated visitor opens Home and sees only a generic welcome screen and login form, with no protected personal details.
2. Angular submits credentials to a same-origin PHP endpoint over HTTPS using POST.
3. PHP validates input, retrieves the predefined account with a parameterized SQL query and verifies its password hash.
4. On success, PHP establishes a server-validated authentication session/token; Angular retains the opaque token in memory only.
5. Angular updates its authenticated state and permits navigation to protected content.
6. On failure, display a generic translated error without disclosing whether the account exists.
7. Each protected API request must independently validate authorization on the server before returning data.
8. On explicit logout, revoke the server-side token, clear in-memory state and redirect to public Home.

### Session lifecycle

- Keep authentication active during normal Angular navigation, language switching and ordinary interactions.
- Never store passwords or authentication tokens in `localStorage`, `sessionStorage`, IndexedDB or persistent cookies.
- A full reload, newly opened tab or reopened page starts unauthenticated with the in-memory design. Document this behavior in the README.
- Do not rely on `beforeunload`, tab-close events or a logout request being delivered when the browser closes.
- Use server-side expiration and revocation for outstanding tokens. Configure a lifetime that supports normal usage; do not introduce aggressive idle timeouts. Exact lifetime and refresh behavior require owner approval.
- Browser closure clears the client's access to an in-memory token in ordinary operation, but cannot guarantee immediate server-side revocation or prevent every browser restoration scenario. Do not claim otherwise.

### Security rules

- Use PHP `password_hash()` and `password_verify()`; never store plaintext passwords.
- Provision only the predefined account. Do not commit its real credentials, hashes or tokens.
- Generate unpredictable session tokens using a cryptographically secure server-side random generator; store only a hash of opaque bearer tokens server-side if this design is used.
- Send bearer tokens only in authorization headers to the same-origin API; never place them in URLs.
- Use parameterized PDO or MySQLi statements. Do not concatenate untrusted SQL inputs.
- Validate and bound all incoming values server-side; apply reasonable rate limiting to login attempts.
- Use HTTPS and avoid unrestricted cross-origin access. Never use wildcard CORS for private endpoints.
- Avoid unsafe HTML injection and bypassing Angular sanitization. Protect against XSS, SQL injection and authentication bypass. If cookie-based authentication is ever approved, add appropriate CSRF protections.
- Use `Cache-Control: no-store` for authentication responses and protected content; do not cache private content via service workers.
- Do not print credentials, tokens, database configuration, SQL details or personal information in console logs or error responses.
- Clear protected application state on logout and invalid/expired authentication; redirect to Home.
- Client-side route guards are for navigation, not a security boundary. All sensitive content and private media must be served by authorized server endpoints, not bundled in Angular JavaScript, translation JSON or public assets.
- A shared account limits individual accountability. Do not claim individual user attribution or complete prevention of copying by authorized visitors.

## 7. Portfolio pages and navigation (AC4, AC5, AC7, AC9)

| Page | Suggested route | Content |
| --- | --- | --- |
| Home | `/` | Public login; authenticated introduction and portfolio overview. |
| About Me | `/about` | Approved hobbies, interests, skills and goals. |
| Education | `/education` | University, studies and academic achievements. |
| Projects | `/projects` | Academic/personal projects, technologies and outcomes. |

- Protect About Me, Education and Projects using an Angular route guard; protect the authenticated Home content through the same server authorization rules.
- Hide protected navigation for unauthorized visitors. Direct access to protected routes must redirect to `/`.
- Show a clear active navigation state, appropriate loading indicators and translated error states.
- Maintain authentication during in-app navigation and use smooth transitions without a full reload.
- Handle unknown routes safely; do not expose protected information in route metadata or page titles before login.
- Configure and test hosting-compatible routing for direct URL visits. SPA fallback rules must not intercept PHP API requests or static assets. If clean URL rewrites are unavailable, document the limitation and obtain approval before adopting hash routing.

## 8. Localization (AC6, AC8, AC13)

- Support `en`, `ru` and `kz`; use a shared translation key structure.
- Translate navigation, labels, buttons, validation messages, loading states, error messages, headings and portfolio content, including informative alternative text.
- Store public interface translations locally. Keep translations containing protected personal content on the server and retrieve them only after authorization.
- Do not call external translation services or load resources from third-party CDNs.
- Switching languages must not reload the entire application or change authentication state.
- Update the document language attribute (`lang`) when the language changes.
- Ensure fonts support Latin, Cyrillic and Kazakh characters such as Ә, Ғ, Қ, Ң, Ө, Ұ, Ү, Һ and І.
- Check for missing keys, untranslated placeholders and text overflow in all languages. Do not fabricate translations of personal information that has not been supplied.
- Default language: English, as a proposed implementation default unless the owner specifies otherwise.

## 9. Visual design and accessibility (AC9–AC12, AC15)

- Use Bootstrap for responsive layout and styling, combined with a consistent custom dark theme and green accents.
- Use shared theme variables for colors, spacing, typography, borders and motion.
- Keep a professional visual hierarchy; use readable typography, consistent cards and restrained animations.
- Build reusable components for navigation, footer (if needed), page sections, project cards, language selection, login and status messages.
- Use CSS transitions or Angular-compatible animation mechanisms. Prefer transform/opacity animations and avoid blocking the main thread.
- Respect `prefers-reduced-motion`; preserve all functionality without animations.
- Target WCAG 2.2 AA accessibility as an engineering baseline. Do not claim formal conformance without an audit.
- Use semantic HTML, logical heading order, descriptive links, labeled form controls and meaningful alt text for informative images. Decorative images should use `alt=""`.
- Support keyboard navigation, visible focus, appropriate focus management after navigation, and accessible status/error announcements.
- Do not communicate errors or status through color alone. Aim for contrast of at least 4.5:1 for normal text and 3:1 for large text and applicable non-text UI elements.
- Test representative widths such as 360 px, 768 px, 1024 px and 1440 px. These are proposed testing widths, not fixed layout limits.
- Avoid clipping, overlapping controls and unnecessary horizontal scrolling. Verify all three languages at mobile widths.
- Do not create fake personal photos, qualifications or achievements. Use neutral placeholders until approved assets are available.

## 10. Privacy, networking and performance (AC6, AC8, AC14)

- Use locally bundled Bootstrap, fonts, icons, translations and other resources; no runtime CDN dependencies.
- No analytics, ads, tracking pixels, external telemetry, external translation APIs, embedded third-party widgets or external data collection.
- Necessary requests to the same-origin hosting server/API are permitted; PHP may connect to the configured MySQL server. Do not add unrelated external services.
- Store only data necessary for authentication, approved portfolio content (if database-backed), and minimal server-side security/session state. Do not collect unnecessary visitor profiles or personal details.
- Host protected images and documents behind authorization; ensure they cannot be retrieved via a public direct URL.
- Optimize images, avoid redundant API requests, and do not fetch private content before authentication.
- Avoid unnecessary polling, expensive animations, large dependencies and repeated full page reloads.
- Handle loading, network failures and database errors gracefully with translated generic messages.
- Proposed performance targets for evaluation: LCP <= 2.5 s, INP <= 200 ms, CLS <= 0.1 under a documented representative test environment. These are recommended targets, not existing contractual acceptance thresholds; report actual measurements and hosting limitations.
- Do not promise privacy beyond the application's control: the hosting provider may retain operational logs, and authorized viewers can copy displayed content.

## 11. Database and configuration (AC1, AC2, AC6, AC8)

- Keep a minimal database schema: predefined account, server authentication state if needed, and portfolio content only if a database-backed implementation is justified.
- Include a versioned schema or migration and a safe account-provisioning procedure without real credentials.
- Use `utf8mb4` for multilingual content and database connections.
- Store credentials in server-side configuration excluded from Git and inaccessible from the web.
- Provide a safe configuration example with placeholder values, never production credentials.
- Use the exact database hostname, username and database name provided by the InfinityFree control panel during deployment; do not guess these values.
- Restrict database permissions to those required by the application to the extent the hosting provider permits.
- Do not attempt destructive migrations, reset a live database, or deploy to production without explicit owner approval.
- Never use real private portfolio content in automated test fixtures. Use fictional data and an isolated test database or mocks.

## 12. Development workflow

1. Inspect the project, existing tests, package manager, configuration and relevant ACs before editing.
2. Identify the smallest implementation plan, affected files, security implications and relevant tests.
3. Implement focused changes without overwriting unrelated user work.
4. Add or update tests for every changed behavior, including failure cases and security boundaries.
5. Run available frontend and backend checks; fix failures caused by the changes and rerun checks.
6. Review the diff for exposed secrets, leaked content, unnecessary dependencies and regressions.
7. Report changed files, rationale, AC coverage, verification evidence and unresolved limitations.

### Environment and commands

- Inspect `package.json` and the lockfile before running package commands. Respect the existing package manager and pinned versions.
- With npm and an existing lockfile, prefer `npm ci` for reproducible installation; use `npm install` when intentionally adding a required dependency or when no lockfile exists.
- Do not introduce packages solely for features that Angular, Bootstrap, PHP or the browser can already provide.
- Run the actual configured test, build, typecheck and lint scripts. Common npm commands are shown below; use only scripts that exist and adapt flags to the configured runner.

```bash
npm ci
npm test
npm run build
npm run lint
npm run typecheck
```

For PHP files, run `php -l path/to/file.php` and the configured PHP test suite, if available. Use a non-watch test command for automated verification. If a command fails due to missing dependencies, inspect the cause, install authorized project dependencies if appropriate, and retry. If the environment lacks PHP, MySQL or browser tooling, report which checks could not run; never pretend they passed.

Do not modify acceptance criteria or weaken tests merely to obtain a passing result. Do not commit, push, publish, deploy or change production infrastructure without authorization.

## 13. Testing requirements

Use unit tests for services, guards and component logic; integration tests for PHP endpoints and database interaction; and browser/end-to-end tests for cross-component flows. Follow the existing testing stack instead of installing multiple competing runners. Where a test cannot run locally, document the exact manual verification procedure.

| Test ID | Required behavior | ACs |
| --- | --- | --- |
| T01 | Valid credentials grant access; invalid and empty credentials fail. | AC1, AC2 |
| T02 | Unauthenticated direct route access redirects to Home. | AC7 |
| T03 | Missing, invalid, expired or revoked tokens cannot access private API responses or media. | AC7, AC8 |
| T04 | In-app navigation and language switching preserve authentication. | AC3, AC5, AC13 |
| T05 | Reload, new tab and close/reopen do not restore client authentication under the selected in-memory design. | AC3 |
| T06 | Explicit logout revokes authentication and removes private UI state. | AC3, AC7, AC8 |
| T07 | SQL injection-like login input does not bypass authentication; login rate limits behave as configured. | AC1, AC2, AC7 |
| T08 | All four pages render approved, appropriate content after authentication. | AC4 |
| T09 | Internal navigation uses routerLink and avoids full page reloads. | AC5, AC9 |
| T10 | All three languages render complete translations, including error states and alt text. | AC13 |
| T11 | No unauthorized external requests occur; no sensitive data exists in public bundles/assets. | AC6, AC8 |
| T12 | GUI components follow modular structure and dark green theme. | AC10, AC12 |
| T13 | Keyboard navigation, form labels, focus, contrast and reduced-motion behavior work. | AC9, AC11; accessibility |
| T14 | Mobile, tablet and desktop layouts remain usable in every language. | AC15 |
| T15 | Navigation and interaction performance are measured; loading and database failure states are usable. | AC2, AC14 |

Test authorization with direct HTTP requests, not only through the browser interface. Include regression tests for any security or functional bug fixed. Never claim AC2 is verified on InfinityFree based solely on mocks or local tests.

## 14. Documentation and deployment

Maintain a README covering:

- Project purpose, technology stack and directory structure.
- Local setup, package installation, Angular development server and local PHP/MySQL setup.
- Environment/configuration placeholders and safe account provisioning.
- Available test, lint, typecheck and build commands.
- Angular production build and InfinityFree deployment procedure, including the document root, PHP API, database settings, HTTPS and route fallback.
- Authentication behavior, including reload/new-tab limitations and server token expiration.
- How to edit approved personal content and maintain the three translations.
- Known hosting restrictions, security limitations and unverified requirements.

After deployment (when authorized), check HTTPS, direct routes, database connectivity, login, protected API access, logout, all translations and the absence of publicly accessible private assets. Never place real credentials in README examples, screenshots or issue descriptions.

## 15. Definition of done and agent report

A change is complete when its relevant acceptance criteria are implemented, regression tests are added where appropriate, available checks pass, and no new security, accessibility or privacy regression is introduced. Unverified criteria must be explicitly identified.

Use this report format after implementation:

```text
Summary:
- What was implemented or fixed.

Changed files:
- path/to/file — purpose of the change.

Acceptance criteria:
- ACx / USx — implemented, verified, partially verified, or blocked.

Verification:
- Command — actual result (pass/fail/not run), test counts when available.
- Manual/browser checks — actual observations.

Security and privacy:
- Relevant checks, risks and limitations.

Remaining work / blockers:
- Unverified behavior, hosting constraints or decisions requiring owner approval.
```

Never invent test output, successful deployments or verification evidence. Preserve the original project scope and treat user-provided acceptance criteria as the primary authority.
