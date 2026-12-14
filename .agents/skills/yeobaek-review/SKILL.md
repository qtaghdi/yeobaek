---
name: yeobaek-review
description: "Review or evaluate Yeobaek articles and examples for correctness, depth, visual detail, accessibility, source fidelity and release readiness."
---

# 품질 검수

- Inspect the original article, code, evidence and rendered page. Record route, revision, environment and observation. Source inventory cannot certify rendered quality.
- Review author-confirmed private experience separately from technical evidence. Check that the account stays within the shareable facts and contains no nonpublic links, code, documents, data or screenshots. Verify general technical claims from public sources or a reproducible example. Do not reject a confirmed account solely for lacking a public project link, or treat a hypothetical example as an observed result.
- Score separately: factual accuracy/provenance; conceptual depth; practical usefulness; visual mechanism; actual interaction/accessibility. Use 0 (missing or wrong), 1 (partial), 2 (clear and evidenced). Skip visual or interaction only with a reason. Any incorrect fact or broken action blocks release regardless of total.
- Check the first reading journey and the difficult boundary case. Verify links, anchors, search/contents registration, keyboard and pointer, theme, mobile layout, reduced motion and no unrelated side effects. Inspect output and geometry; don't certify quality from green CI alone.
- Match each reader instruction to the exact rendered DOM element, accessible name and actual interaction contract; a generated source link and its citation number must share one anchor and one tooltip. Distinguish observed behavior from proposed demo behavior.
- Compare representative before/after screenshots and behavior. Report verified, failed, not applicable and unverified separately.
- Run the repository's check/lint/test/build/test:build/test:browser plus applicable browser matrix. Confirm exact PR revision before merge; validate deployed URL if asked to deploy.
- When an author-approved draft is promoted to a public article, require the article, `src/features/navigation/document-sections.mjs` and README's public article list in the same change. Verify their route and order against generated HTML, Markdown, search, sitemap and llms.txt. Keep unapproved drafts out of every public index.
- Maintain an actionable backlog. Group recurring defects by owning skill and revise instructions after real evidence, not after arbitrary cosmetic preferences.
- Inspect visible heading permalink geometry (including reference notes), checkbox and select options, cursor state, both themes and actual focus indicators. Verify prose emphasis and line wrapping with inline strong/em and references; inspect readable fallback without script. Do not infer visual quality from source or screenshots of only one state.
- Review independent UI controls in every consuming example, not only component screenshots. Verify keyboard and pointer parity, form reset, disabled controls, tooltip text/hover/focus cleanup, and no external UI runtime dependency. Check mixed Korean/English, inline code, emphasis, headings, tables and long identifiers at multiple reading widths.
- Verify actual line text and relative final-line length, not just overflow. Keep a regression fixture for a real article paragraph at multiple widths, including the CSS fallback; do not disable the wrapping improvement globally to solve a single overflow.
- Audit the entire reading sequence, not just factual sections: does the opening question receive an answer at the actual end? Are validation details integrated into the relevant mechanism, and are visual examples presented before interpretation? Identify redundant caveats, abrupt conclusions and unnecessary appendix-like sections; preserve necessary scope distinctions.
- Verify initial visual frame at the viewport edge, automatic playback at the central reading area, pause off-screen, re-entry and manual control. Test stationary reading and scrolling in both directions, desktop and mobile.
- For merged citations, verify hover/focus preview, Escape dismissal, click/Enter/tap native footnote navigation, exact target and return anchors, keyboard focus, history traversal and no-script fallback. Confirm only the lower source link opens the original URL and unrelated links retain their original behavior.
