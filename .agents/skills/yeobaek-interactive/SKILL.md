---
name: yeobaek-interactive
description: "Build or revise in-article interactive examples in Yeobaek, including isolated simulators and real DOM or framework demonstrations."
---

# 인터랙티브 예제

- Plan a short reproducible reader action and an observable result for each state; the article explains what to try and why.
- Keep demonstrations inside the article. For browser chrome, navigation, networks or file operations that would otherwise disrupt the site, use a clearly labeled isolated virtual environment with no real navigation, popups, storage writes or network side effects.
- When a real DOM or React behavior is the teaching target, use real platform APIs inside the bounded demo and report actual values; explain synthetic traces as models. Do not simulate results while claiming measurement.
- Separate pure state model from rendering where state transitions are complex. Include deterministic initialization, reset, alternate and boundary cases, accessible names, keyboard and pointer controls. Retain focus where possible.
- Use Yeobaek's own controls, based on native semantic elements. Do not add an external UI component library. Preserve intentional native behavior and educational contrasts. Keep width bounded; no incidental horizontal scroll or page jump; test 320px and both themes.
- Verify actual rendered outcome after every meaningful input, not merely toggled state. Check no real URL change, popup, storage mutation, unintended scrolling or console errors for simulations.
- SSR and delayed hydration must preserve the initial readable result while blocking actions that depend on React. Use the shared ExampleReadiness boundary unless an existing equivalent is needed. Native fields that need React must be disabled before React commits; React-managed links and intentional non-native controls must also be unable to navigate or act. Preserve independently functioning HTML behavior (for example, the dialog command) and test its first click before hydration. Test the delayed module, first input after readiness and no-script fallback, not merely the fully hydrated example.
- Preserve existing tests; revise obsolete expected UI actions only to assert the new equivalent contract.
- Apply the shared Yeobaek control tokens to every compatible native and Yeobaek UI control. Inspect enabled, hover, active, selected, keyboard focus and disabled states with correct pointer/text/not-allowed cursors, including Select options, checkbox labels and indeterminate state. Keep intentional teaching differences intact; never change behavior just for visual consistency.
- Explain what the reader can manipulate and observe, not merely what the demo does not do. State meaningful isolation or measurement limits once, where relevant, without duplicating defensive text. Verify that every stated reader action actually produces the described result.
- Keep citation hover/focus previews close to the single combined trigger without interrupting the reading position. On activation, preserve native same-document footnote navigation and exact return anchors. Verify pointer, keyboard, touch and no-script behavior separately.
