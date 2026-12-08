## Completed original-source review — 8 December 2026

The separate original-runner review is published as Site version 113, UI `69a2e366d3fdcc294303757092f2e807c7be2688`. Read [the completed 27-point checklist and new-session handoff](runner-original-continuity-20261208.md). English: https://eva-content-review.jdlagop.chatgpt.site/en/review/runner-original-continuity . Spanish: https://eva-content-review.jdlagop.chatgpt.site/es/review/runner-original-continuity . Main/default and all lower landing content remain preserved. The older launch notes below remain historical business/integration context.

# EVA rebrand launch handoff

Updated 24 November 2026. GitHub `imthejuandi/EvaRebranded`, branch `main`, is the consolidated workspace for finishing the rebranded website. The user requested this preparation and explicitly postponed publication to `evahealth.es`.

## Approved baseline

The current review is **version 70**, UI `58bac762100a18c440b38429dee95f4663194e2d`. SAVEE-informed proportions slim the dashboard-derived levels to two rows, 28px plots and 14px rings. The example is2.9 mg/L and the sourced lab reference is<3 mg/L, labelled Lab’s reference range. The recommendation footer and related review directive are removed. Native EN/ES geometry, type/focus/source checks, text/graphic contrast and no-JavaScript rendering pass. The slim graphic is retained; actual owner review remains pending. Both opening buttons now share one slim 44px row, with explicit quarterly-subscription wording and the marker count/VAT price on one metadata line; [CTA refinement checks](hero-cta-qa.json) record the fresh native 60 scope. The “There’s more to normal” chapter now visually plots the different levels. Shared-scale range geometry is an explicit latest owner requirement and supersedes the earlier no-axis rule. The <1 category is not a universal optimum; the previous >2 review footer is removed. [Current checks](range-graphic-qa.json) retain all owner corrections, primary sources, independent readings and native evidence. Alex’s 2.1 case elsewhere is unchanged. The main evidence lead refers simply to adults, with the location retained in the official study citation. The runner offers concise free-first and kit choices. The following editorial statement asks “What does ‘healthy’ really mean?”, presents qualified 10% prediabetes and 46% undiagnosed type 2 diabetes findings, links to the ONS study/data and closes with the approved data-interpretation bridge and one free action. Both findings concern adults in England who rated their health good or very good; 46% additionally requires type 2 diabetes. These are historical 2013–2019 England estimates, not current Spanish prevalence. [Opening evidence and checks](problem-opening-qa.json). [Free report format and three-specialist review](report-format-qa.json). A free account includes five report uploads in total. Reports are unlimited while the home-kit subscription is active or for one year from purchase of the separate €499 clinical panel. The clinical panel is a one-time purchase and requires no subscription. [Upload allowance QA](upload-allowance-qa.json) records the published checks. [Quarterly kit QA](quarterly-home-kit-qa.json) records the provisional offer.

Review: [English](https://eva-content-review.jdlagop.chatgpt.site/en?review=70) · [Español](https://eva-content-review.jdlagop.chatgpt.site/es?review=70). The query is a review label; native receipts in [SESSION_HANDOFF.json](SESSION_HANDOFF.json) identify the actual deployment.

Preserve the runner, analog dots, typography, Tasso footage, dashboard examples, lifestyle imagery and narrative order. Free interpretation of previous reports leads. The optional home kit is a **quarterly subscription for 13 biomarkers, cancel anytime**. Its provisional review price is **€99 + VAT per quarter**, pending final pricing. The separate €499 laboratory service has its own terms.

Version 39 groups Method controls with their copy, stacks guided results at 701–1050px, uses 72px phone offer bottom padding and balances the founder quotation. Version 40 further condenses dashboard examples and removes outgoing reference symbols. Version 41 starts Trend in One reading, reveals history only on request, and explains comparable repeat tests, baseline and context with an individualized cadence. Version 42 shares the installed Hanken 400/600 type roles and spacing across these examples, quiets secondary marker controls, and improves text contrast while preserving the established glass/dots. Approved media and application flow handlers are preserved.

## Current behavior

The repository contains source, required media and fonts, EN/ES public pages, Spanish application preview, archives, integration references and verification evidence. Node 24, Codespaces and the lockfile support development; [README.md](../README.md) contains the commands.

The current build is a static review export with 113 routes. Account, report-upload and checkout screens demonstrate browser-local fictional state. They do not provide production account creation, document processing, payment, email delivery, AI inference or health-data storage. No real upload or purchase was performed in the recorded browser checks.

The dashboard integration directory is an inactive reference from an earlier backend revision. Its intercepted-SDK tests do not validate the current production service. See [backend connection notes](backend-connection.md) and [dashboard integration notes](../integration/dashboard/README.md).

## Remaining details before launch

1. **Keep commercial facts consistent.** Carry the quarterly fee, cancellation and the named 13-marker panel from the public offer to payment and receipt. Check any restored historical content against the current terms before putting it in a customer journey.
2. **Verify purchase and cancellation.** Confirm final pricing, the VAT-inclusive payable amount, delivery and fulfillment terms, any separate future-panel prices, and how cancellation takes effect in the real service. Exercise quarterly billing and cancellation with test payments before taking orders.
3. **Verify upload limits in production.** Enforce five free uploads per account in total. Check the home subscription and one-year clinical-panel window independently when granting unlimited uploads. Verify the fifth free upload, the next attempt, active/expired access and overlapping entitlements using server-side account, purchase, billing and usage records.
4. **Finalize legal and contact content.** Review privacy, cookies, service terms, consents and operational/contact details against the actual service and vendors.
5. **Integrate the real application.** Reuse existing production authentication and backend through explicit adapters. Verify report ownership, signed uploads, processing jobs, entitlements, consents, checkout, fulfillment, account operations and AI streaming. Replace each mock path when its real integration passes.
6. **Choose the deployment architecture.** The static export supports review. Production authentication, secrets and server endpoints need an appropriate runtime and configuration. Connect those after integration, preserving EN/ES routing and existing data.

## Verification and publication hold

[Version 38 QA](final-browser-qa.json) records 18 desktop/phone scenarios across EN/ES, including keyboard/media/reduced-motion controls and fictional entry flows. [Version 39 QA](format-spacing-qa.json) records responsive layout, tablet picker, Method grouping, founder wrapping and offer/footer checks with live screenshots. TypeScript, the 113-route build, English-route audit and relevant Method checks passed for the approved source.

The final healthy-statement review is recorded in [opening QA](problem-opening-qa.json) and [version 54 evidence](browser-qa-v54/README.md). Four fresh final 54 render profiles passed after a locale-scoped Spanish desktop heading adjustment. Ten wider version 53 layout/reflow profiles, fourteen core landing cases and six entry flows passed and are reused for behavior unchanged by the three-line CSS successor. Current 200% coverage is effective viewport/DPR reflow, not actual browser-chrome zoom. No mutating requests or real uploads/purchases were made. The final source detector returned zero findings and the fresh production build exported 113 routes. The accepted 2.5-second runner timing and existing methodology figures are preserved.

Version55 shortens only the main bilingual evidence lead. Three fresh native55 rendered checks passed in English desktop, Spanish desktop and Spanish phone; unchanged54/53 regression evidence remains applicable. See docs/browser-qa-v55.

Version 62 simplifies only the normal-range proof. Eight fresh native 62 profiles passed English/Spanish desktop, phone, tablet and reduced-motion checks. The prompt/review iterations and actual 60-to-62 text, prose, glass and section measurements are recorded in [range QA](range-conciseness-qa.json). These are agent editorial heuristics and viewport emulation, not human usability research or physical-device performance.

Version 63 adds the shared-scale 3.2 mg/L example, strict European >2 if persistent wording and explicit future-risk relevance. Eight actual 63 profiles passed against an eight profile 62 baseline. Actual word, prose and height changes are reported without a fixed reduction target. CMO review is agent evidence review, not human medical approval; no universal optimal range or individual risk prediction is made.

Native 64 replaces the rejected graphic with explicit comparisons. The original 63 functional/source evidence remains true, but the actual owner semantic rejection overrides the earlier model pass. Fresh A/B editorial image readings are preserved verbatim with residual questions, not described as proof that most people understand.

These results establish the review experience. They do not validate physical-device performance or production authentication, payments and medical processing. Verify the integrated system before launch.

Keep `evahealth.es`, its DNS, production hosting and real services unchanged while final details are completed. This synchronization does not create a hosting project, modify domains, activate integrations or perform a production deployment.

Continue editing GitHub `main`. The existing review Site remains available for design review; its project is `appgprj_6ae2409926cc819180f1453af398551d`. Review updates use the established Sites workflow and preserve its audience. Record exact source/build receipts and distinguish GitHub HEAD from deployed UI.

After the remaining details are complete and the user explicitly requests launch, prepare and verify the concrete production release before changing hosting or domains. Keep the previous production release available for rollback.

Native 65 restored the graphic as a one-input/two-output comparator relay. Final native 66 lightens the conditional amber text after a measured 3.87 contrast failure and fixes tablet footer wrapping. The final five profile minimum painted text contrast is 4.89. This is a finished review-site refinement; evahealth.es remains on hold.

Version 67 adds the current official AHA category source and quantitative two-track comparison at the owner’s request. The same sample lies inside this lab reference and outside the lower relative hs-CRP risk category. Earlier66 agent approvals did not satisfy the owner’s visual requirement; preserve that feedback.

Version68 visually reuses ExecutiveReading EvidenceRange’s dot-field/ring language and the fixture/CapsuleRange 0–5 domain. Per-row adaptive scales and inclusive fixture classifications are not copied; actual dashboard source/data stay unchanged. See current range QA and native 68 evidence.

Version 69 uses publicly inspected SAVEE still references for proportion and restraint, with no reference artwork bundled. It retains exact common-scale levels and readable copy while reducing graphic mass. Current records are in browser-qa-v69.

Version70 implements the owner’s2.9/<3/label/footer edits with a freshly verified Valley Hospital catalog source. Eight native profiles, four painted text/graphic contrast profiles and no-JavaScript rendering pass. A subsequent visible-explanation proposal and durable review workflow are documentation only until owner review.
