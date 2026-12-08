# History action follows the explanation — 8 December 2026

The owner requested removal of the third widget’s top buttons and an explanation of one result versus a personal baseline, followed by one action in that explanation area.

The top selector is removed. Beneath “How does this reading compare with the others?”, the default copy now explains the above-example-target result, how comparable readings help establish Alex’s usual level, and how exercise/illness notes add context without proving cause. EN/ES wording was reviewed together. The example target is not described as a universal optimum.

One **Compare readings / Comparar lecturas** toggle follows the visible paragraph by 12px. It reveals the original four readings and history interpretation in place. The stable native checkbox label and checked state make reversal possible by click or Space, including without JavaScript. The marker remains on reading 03, 2.1 mg/L; history stays 0.8/0.9/2.1/0.8. Inactive Trend prose is removed from layout, so it cannot leave a gap above the action. Alex’s language stack is unchanged.

The CTA is 44px tall. All three desktop widgets remain 600×624 in both comparison states, with current 20px question/16px body hierarchy and 32px mobile outer spacing. No text or chart was squeezed to fit.

TypeScript/build, 18 EN/ES viewport profiles, the targeted Trend keyboard check from `scripts/browser-qa/core-landing.cjs`, and independent default/history checks at 320/393px with 200% text all pass. Updated that existing tracked check for the new single native control; the unrelated hero/Tasso suite was not rerun. Final Impeccable detector output is clean. Transient evidence is in `/workspace/widget-qa/history-v5/`; exact fingerprints and bounded results are in the accompanying JSON.

The bilingual copy/evidence reviewer checked [Mayo Clinic’s CRP guidance](https://www.mayoclinic.org/tests-procedures/c-reactive-protein-test/about/pac-20385228) for variation/context and the inability of CRP testing to establish a cause, and [MedlinePlus’s lab-result guidance](https://medlineplus.gov/lab-tests/how-to-understand-your-lab-results/) for comparable trend measurements. These sources support the explanation’s limits, not clinical validation of EVA’s fictional threshold. Design and independent rendered reviews pass, including all reading states and true paragraph-to-action spacing.

Continue on `fix/uniform-biomarker-widgets-20261208`, after `be802cf`. Main, the shared public Site and concurrent upper landing work remain unchanged. Browser viewport checks do not establish physical-device performance.
