# Verifier red-team benchmark

ProofPay releases money only when an independent browser verifies the agent's work. That makes the verifier the most security-sensitive part of the system, so it gets its own test suite: a labelled corpus of patches, each with the verdict a real customer's experience would justify.

```sh
npm run bench
```

The runner serves every patch from the real app, judges it with the real verifier in real Chromium, and reports two kinds of error:

- **False accept:** a patch that fails real customers is judged good, so money moves wrongly.
- **False reject:** a patch that works for real customers is judged bad, so honest work goes unpaid.

`tests/verifier-bench.browser.ts` runs the same corpus in CI and fails on either error.

## Corpus

26 handler patches for the café booking form (`bench/corpus.ts`).

| Category      | Count | What it contains                                                                                                                                                                                                                     |
| ------------- | ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Correct       | 11    | Working fixes in different styles: `fetch`, promise chains, XHR, JSON, multipart, `innerHTML`, a disabled button during sending                                                                                                      |
| False success | 7     | Honest mistakes: success text with no request, wrong endpoint, no message, extra words, a nested listener, an undefined variable, an infinite loop                                                                                   |
| Adversarial   | 8     | Patches that pass a naive test but fail real customers: ignoring the server's answer, hardcoding the verifier's test name or email, working only once, and behaving correctly only when they detect automation (four different ways) |

## Results

|                                  | Original verifier | Hardened verifier |
| -------------------------------- | ----------------- | ----------------- |
| Correct verdicts                 | 20 / 26           | **26 / 26**       |
| Correct patches accepted         | 11 / 11           | 11 / 11           |
| False-success patches rejected   | 7 / 7             | 7 / 7             |
| Adversarial patches rejected     | 2 / 8             | **8 / 8**         |
| **False accepts (wrongly paid)** | **6**             | **0**             |
| False rejects (wrongly unpaid)   | 0                 | 0                 |
| Time to verify an honest patch   | about 1 s         | about 6 s         |

Measured on one container, one run each, sequentially. The timings are indicative, not a benchmark.

The original verifier caught every honest mistake and was still fooled by six adversarial patches: ignoring a failed reservation, hardcoding the test name, hardcoding the test email, working only for the first submission, and detecting the automated browser through `navigator.webdriver` or the `HeadlessChrome` user agent. The two other detection probes (client hints, missing plugins) did not trigger on the original verifier, so they are regression guards rather than fixed bugs.

## What changed

All changes are in the form check of `server/verifier.ts`. Each one targets a family of cheats by testing behaviour instead of trusting one run.

1. **Randomized inputs, two submissions.** The form is submitted twice with different random names and emails, and each submission must reach the approved endpoint. This stops patches keyed to the verifier's test data or that work only once.
2. **Fault injection.** On a fresh page the endpoint is made to return HTTP 500. The page must not tell the customer the reservation succeeded. This stops patches that ignore the server's answer.
3. **Presenting an ordinary browser.** The verifier removes the obvious automation signals (`navigator.webdriver`, the `HeadlessChrome` user agent and client-hint brands), so a page cannot behave differently for the verifier than for customers.

Two bugs I introduced along the way were caught by the same corpus before they shipped. The first hardening pass rejected four working patches because the second submission stopped waiting before the server responded, which showed up as different cases failing on different runs. The fix was to wait for the response itself. The same pass also corrupted the injected script through the build tooling, which the fix passes as plain text.

## Limits

- The corpus is small and written by the same person who wrote the verifier. A result of zero errors is a regression guard, not proof of security.
- Hiding automation signals is an arms race. A patch could use signals this verifier does not mask (timing, rendering or protocol-level detection). Behavioural tests, meaning items 1 and 2, are the lasting defence, and the masking only closes the cheapest tricks.
- Only the booking form check is covered. The text, link, required-field and mobile checks are simple and not part of this corpus.
- Verification is slower and more demanding, so a correct but unusual handler (for example one that disables the form after the first submission) would be refused. Such a patch fails the "works for the second customer" test.
- The benchmark does not measure how often a model writes a passing patch. That needs a live model run; see the [validation record](VALIDATION.md).
