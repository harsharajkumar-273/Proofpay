# Validation record

## October 29 launch rehearsal

- A clean export of tracked source, without `.env`, existing dependencies, or generated assets, passed `npm ci`, the production build, all 70 then-current unit/API tests, and all five browser acceptance cases. The dependency audit reported zero known vulnerabilities.
- The subsequent unsigned-webhook regression test brings the current suite to 71 unit/API tests plus five browser cases.
- Found an unrelated local service bound to IPv4 port 3001 while ProofPay was listening on IPv6 at that port. The development API now binds explicitly to IPv4, and the Vite proxy follows `PORT` from configuration. This makes port conflicts explicit instead of routing frontend requests to another service. Local rehearsal uses API port 3002 and `http://127.0.0.1:5173`.
- Registered a temporary PayPal sandbox webhook through an operator-approved HTTPS tunnel. The public health check succeeded. The hardened public endpoint rejected an unsigned event with HTTP 400 before any PayPal verification request. The temporary webhook registration was deleted and the tunnel stopped after testing.
- PayPal returned no recent app events available for replay. Signed delivery, duplicate signed replay, capture, and refund remain unverified with the real provider. A blocked capture-gate probe did not execute; no capture or refund was issued during this rehearsal.
- Repeated the actual browser-backed guide through the interface: four passes and one failed reservation, followed by five passes and an automatic **simulated** capture. The failed reservation check took 4.2 seconds in this individual local observation.
- Created a 60-second silent storyboard preview from captured UI stills, explicitly labeled authored deliveries and simulated payments. It is a local draft, not a recording of a live model run or the final public YouTube submission.
- AI configuration and Render sign-in were deferred by the operator. Hosting, independent participant feedback, live AI delivery, and the final provider video remain outstanding.
- A local Docker image build installed dependencies and browsers but lost the Docker daemon connection before completion. Docker Desktop then failed to respond; container startup, external PostgreSQL, and separate-container worker operation remain unverified.
- During that build, a browser rerun had two failures, including an inconclusive reservation result. After the Docker build stopped, the complete browser suite passed all five cases without changing deadlines or pass criteria. This is an observed resource-contention correlation, not proof of the underlying cause.
- The new `npm run smoke -- <origin>` command passed against the running local web service and worker in 17.1 seconds: broken run 9.4 seconds, corrected run 5.0 seconds, authenticated screenshot available, anonymous screenshot access rejected, and automatic simulated capture recorded. These are individual local measurements. The same command is ready for the hosted origin; it does not replace live-provider or human usability testing.

## Verified during implementation

- TypeScript validation and Vite production build.
- Initial prototype fresh-source check: npm ci and production build passed without existing node_modules or generated assets. The expanded agent build also passes TypeScript and Vite checks.
- Source formatting check passed.
- Current automated suite: 80 passing domain/API/standing-rule/payment-adapter/recovery/agreement-change/walkthrough tests and 8 passing browser acceptance tests.
- Completed the full simulated walkthrough through the interface, including both roles, both deliveries, manual acceptance, scope advice fallback, and receipt.
- Observed local UI run durations: 7.6 seconds for the broken fixture and 3.8 seconds for the corrected fixture. These are individual development-machine observations, not benchmarks.
- Real Chromium fixture test: broken delivery returns four automated passes and a failed booking check; corrected delivery returns five automated passes. Screenshots are captured and manual design remains a buyer decision.
- Dependency audit after upgrading Zod: zero known vulnerabilities reported.

See the current test suite for the exact assertions; rerun it after configuration or deployment changes.

## Provider connection check

- PayPal sandbox OAuth authentication returned HTTP 200 with the configured REST app credentials. The running local app reports `paypalConfigured: true` and `aiConfigured: false`. Secrets remain in the ignored local `.env`; no access token is stored in this record.
- After the user approved checkout with a sandbox personal buyer, the application confirmed an actual $75 sandbox authorization through the configured REST app. The stored payment status is `authorized`, with a provider authorization ID and expiry; no capture was issued and standing rules remain disabled.
- Sandbox capture, refund, and verified webhook delivery still need an end-to-end provider run. The model-backed delivery is also pending AI configuration.

## Agent-work validation

- Verified task commissioning and the missing-key behavior through the interface. The app shows no fabricated agent run when OpenAI is unavailable.
- Verified buyer-only consent for standing rules, monthly-budget reservation under concurrent deliveries, paused rules, expired authorizations, scope resolution, and unresolved captures.
- With real Chromium and a **deterministic test model adapter**, a false-success patch failed because no reservation POST succeeded. A revised patch passed five browser checks, submitted a stored artifact, and triggered simulated automatic capture under the buyer’s standing rules.
- The artifact’s full HTML SHA-256 matches the submitted delivery record. Generated content runs under an opaque-origin CSP, and screenshots remain authenticated.
- An unsuccessful two-attempt repair did not submit a passing delivery or capture payment.
- Browser tests run sequentially to match the single-job worker. One concurrent-run fixture failure was investigated; the complete sequential suite passes.

## Not yet verified

PayPal sandbox OAuth and buyer-approved authorization are confirmed in the provider connection check above. A live model-generated repair, an actual OpenAI call, sandbox capture/refund, verified provider webhook delivery, external PostgreSQL deployment, Render deployment and YouTube upload remain unverified.

## Launch acceptance

- Configure `.env`, real role invitations, and an HTTPS test website with an approved form endpoint.
- Generate criteria with a real AI call; check selectors and manual criteria.
- Confirm separate buyer/developer sessions cannot switch roles or access another workspace.
- Authorize and capture a real sandbox order. Record transaction IDs and confirm the sandbox seller receives the capture.
- Retry the capture request and confirm the same transaction returns.
- Replay a signed webhook and confirm it is processed once; verify an unsigned event is rejected.
- Test cancellation, genuine authorization expiration, a pending PayPal result, and recovery after network failure.
- Deploy web/worker/PostgreSQL and test worker restart recovery.
- Run the full judge demo from a clean browser and a fresh repository checkout.
- Record measured timing, collect actual feedback, publish source with license, and upload the final video.

## Recovery validation

- Completed the interface walkthrough: buyer reported a simulated $75 capture, seller recorded a review and full simulated refund, and buyer saw a $0 refundable balance. Standing rules remained under a safety pause after refund confirmation. See [recovery preview](recovery-preview.png).
- Full and partial simulated refunds retain the original capture receipt and enforce cumulative balance limits.
- Concurrent refund attempts cannot exceed the captured amount; identical request IDs do not duplicate refunds.
- A simulated network failure keeps the amount reserved. Retrying preserves the exact request ID, amount, and note; provider status reconciliation confirms completion.
- Mismatched provider amounts never become confirmed refunds. Definitive failures release reservations, while in-progress/uncertain responses remain pending.
- Verified, duplicate refund webhooks reconcile a tracked operation once. These use mocked PayPal responses, not live sandbox transactions.
- Cases snapshot agreement/evidence data, block capture of the affected agreement, pause new automatic payments across the workspace, and require explicit buyer resumption.
- Buyer/seller permissions, cross-workspace isolation, case reopening, partial-settlement acceptance, and authorization cancellation are covered.
- Actual PayPal sandbox refunds and external PayPal disputes remain unverified without configured accounts. No refund guarantee or legal adjudication is claimed.

## Agreement-change validation

- Proposed changes preserve immutable old/new snapshots, business explanation, effective time, exact diffs, and a canonical proposal SHA-256. JSONB object-key ordering does not create false check changes.
- Pending proposals block manual capture, new authorization, and standing-rule capture for the affected agreement. Cross-workspace access, wrong-role decisions, missing consent, stale versions, modified digests, and duplicate acceptance are rejected.
- Accepting after void creates a new version with fresh approvals and no inherited payment or verification results. A future effective time blocks premature authorization. Declining or withdrawal retains the original terms and records the decision.
- The buyer can ask about changed clauses in a private persisted thread. Review failure leaves the proposal pending with the complete exact comparison available.
- A mocked model response validates full-document review and exact changed-clause citations; fabricated references and quotations are rejected. This is not a live AI review.
- Completed the interface proposal flow with a $2 fixed-price increase and added data-sharing clause, switched to Buyer, verified two exact changes and consent controls, and recorded a buyer question. The isolated demo proposal remains pending for inspection.

## Repository publication

- Published source to https://github.com/harsharajkumar-273/Paypal-AI-hackathon- on branch `main`. GitHub reports public visibility and recognizes the root MIT license.
- Verified all published commits map to `harsharajkumar-273`; the contributor list contains only that account and there are no co-author trailers.
- Configured secrets, local sessions, embedded databases, browser installations, and build output are excluded. The configured-secret source scan passed before publication.

## Buyer decision improvements

- Acceptance requires every recorded diff to be acknowledged in a persisted buyer-only checklist tied to the proposal digest. Missing, partial, duplicate, unknown, or stale references cannot bypass acceptance checks.
- Buyer questions can be linked to a specific change. Business replies do not resolve them; only a buyer can save a resolution explanation. New replies reopen the concern and block acceptance again. A buyer can decline without acknowledging or resolving proposed obligations.
- Private JSON receipt export is authenticated, workspace-scoped, non-cacheable, and contains actual review/consent records and digest consistency checks. Cross-workspace export is rejected. Changed proposal content invalidates acceptance even when an older checklist exists.
- Cancellation closes pending proposals without inventing consent. No new real provider transaction was created for these improvements.
- Interface check: acknowledged both demo changes, reloaded and confirmed persistence, verified the open question still disabled acceptance, marked the sample question no longer blocking, and reopened it to confirm the hold returned. The proposal remains pending for inspection.

- Resolution must reference the latest thread message. A stale screen cannot dismiss a newer reply. See the [buyer decision preview](review-progress-preview.png) and [updated summary](terms-review-preview.png).

## Guided walkthrough validation

- The five-chapter guide derives progress from recorded approvals, rule consent, authorizations, browser runs, and confirmed capture. It pauses on the real failed reservation until the visitor continues, and never infers a receipt from checks alone.
- Fresh-start setup creates a separate demo workspace and session. The original demo’s records are retained; merchant sessions cannot start or advance the guide. Demo funds remain simulated even when PayPal credentials are configured.
- Unit cases cover missing approvals/rules, queued/errored/inconclusive checks, failure-review continuation, newer failed corrections, and capture confirmation.
- The browser acceptance case exercises the actual API, queue, worker, Chromium checks, authenticated screenshot, four-pass/one-fail delivery, five-pass correction, and automatic simulated capture. The optional terms chapter is idempotent and leaves the original capture intact.
- Completed the same flow through the interface, opened the actual failed-check screenshot, resumed at the recorded receipt, and opened the separate follow-up job’s $2-plus-data-sharing proposal. See the [fresh start](walkthrough-start-preview.png) and [recorded receipt](walkthrough-preview.png).
- The guided fixture worker uses a factual template summary, even when a model key is configured. Its browser acceptance test rejects any attempted model call and confirms none occur. The guided core does not wait for an AI summary or require model credentials.
- These are authored fixtures and simulated payments, not an actual AI-generated repair or an additional PayPal sandbox transaction.

## Payment Decision Replay validation

- Current automated suite: 77 unit/API cases and five browser acceptance cases. Snapshot and counterfactual tests cover preserved capture-time inputs, frozen-clock evaluation, changed rules, per-payment boundaries, pending monthly reservations, manual versus automatic eligibility, all four scenario controls, rejected unknown overrides, and legacy receipts without historical snapshots.
- API checks reject anonymous and cross-workspace replay, export, and simulation. Private exports are non-cacheable. The pure scenario tests compare the full workspace before and after to confirm no agreement, evidence, payment, or rules were mutated.
- The browser acceptance walkthrough verifies a new automatic simulated capture records a ready decision, a hypothetical failed booking blocks eligibility, the actual capture ID stays unchanged, and the downloaded proof checksum matches its JSON payload with ten actual screenshots across both fixture runs.
- Tests use isolated databases and simulated payments or mocked provider responses; this feature does not create an additional live AI or PayPal integration claim.

- Interface rehearsal: completed a fresh guided demo, opened its capture-time replay from the receipt, inspected the original ready decision, and exercised all four hypothetical conditions. The original `DEMO-` capture remained confirmed. Downloaded the proof bundle through the interface and independently verified the canonical payload checksum and all ten included JPEG checksums. See [the policy-lab preview](payment-replay-preview.png).

## Agent repair hardening and guided agent chapter

- Ran eleven hand-written handler variants, of the kinds a model plausibly returns, through the real verifier. Seven passed. Four failed as they should: an out-of-scope variable, a Markdown-fenced patch, a nested submit listener, and altered success text.
- A failed form check now reports whether a successful POST reached the approved endpoint, whether the exact text was shown, and any page script error. The agent passes this to the model on its second attempt, together with the page markup. A Markdown fence around a returned patch is removed before the artifact is stored.
- The guided demo offers the repair agent in its fourth chapter when a model key is configured. A browser acceptance case covers it: the route is refused before the failure is reviewed and without a key; a false-success patch fails in Chromium; the revised patch passes five checks and triggers the automatic simulated capture; when no patch passes, nothing is captured and the authored correction still completes the example.
- That case replaces the OpenAI HTTP response with a mock in the Responses API structured-output shape. The request construction, response parsing, real Chromium checks, and payment rules are exercised; **no actual model call was made**. Completed the same flow through the interface against the same kind of mock. A live model-written repair remains unverified.
- Current automated suite after these changes: 80 unit/API cases and eight browser acceptance cases.

## Review fixes

- **Hosted capture:** a process without PayPal sandbox credentials now refuses to reserve a sandbox capture, so a payment can no longer sit in `capture_pending` with no request sent. The Render Blueprint also gives the worker the PayPal credentials, webhook ID and `APP_URL`. Covered by a payment test that removes the credentials and confirms the payment stays `authorized` and no request is made.
- **Guided demo label:** the banner names the delivery that exists (model-written repair, authored correction, or repair agent still pending) instead of the path first tried. Covered by a state test, including an agent failure followed by the authored correction.
- **Preflight:** the webhook comparison uses `APP_URL`, then `RENDER_EXTERNAL_URL`, matching the server. Checked against mocked PayPal responses for a Render-only origin, an `APP_URL` with a trailing slash, a wrong registration, and no origin at all.
- These checks use mocked provider responses. No live OpenAI call or PayPal sandbox capture, refund, or webhook was made.

## Verifier hardening

- Added a 26-patch red-team corpus and `npm run bench`. The original verifier was correct on 20 of 26, with six false accepts, all adversarial. The hardened verifier is correct on 26 of 26. Method, results and limits are in [BENCHMARK.md](BENCHMARK.md).
- The corpus runs in CI as a browser test. It checks the verifier against labelled patches only; it does not call a model or PayPal.
- Current automated suite: 80 unit/API cases and eight browser acceptance cases.
