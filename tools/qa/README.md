Headless Chrome QA over the DevTools protocol (real GPU, real rAF, exact viewports).
The in-app browser pane throttles rAF when unfocused, so timing checks run here instead.

    npm run build
    # serve the project root on :5173 (the "portfolio" launch config), then:
    node tools/qa/cdp.mjs http://127.0.0.1:5173/dist/ tools/qa/desktop.steps.json /tmp/qa-desktop

Each step: viewport [w,h] (+ reduced, js), goto, eval (awaited), sleep, shot.
