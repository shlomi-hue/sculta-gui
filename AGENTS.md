# Sculta GUI

## Start a local session

- Work from this repository root. Use Node.js 24. Run `npm run doctor` to check the local setup. If Node is missing, explain that requirement first.
- Before downloading or installing software, obtain approval naming the package and source. Follow README.md for the pinned dependencies and CLI. Never run a downloaded executable before checking the release checksum.
- Run `npm test` and `npm run launch`. Keep the server process running while the user designs. In a managed browser use `npm run launch -- --no-open` and open http://127.0.0.1:4173 there. Do not expose the server over the network or stop another project to free its port.
- If the current model fails validation, report the error and offer to repair it. Never reset it to the demo automatically.

## Edit a design

- Read the current models/plate.sculta, regardless of its filename. Preserve the user's design and change only the requested features. The browser can hold unsaved drafts that are invisible to a file editor. If the user is editing simultaneously, coordinate before writing.
- Use millimetres, Z up and one named output. Prefix temporary solids with an underscore. Put adjustable numeric assignments on separate lines. Use the installed `.tools/sculta spec` for syntax.
- For substantial edits, validate a candidate in memory with build(source) from engine.js before saving. Recheck the original file for intervening edits and stop on conflict.
- After saving, run `npm test` and check the local /state response for dimensions, watertightness and print warnings. Never send that response externally. Report what was verified. A closed mesh alone cannot guarantee physical fit.
- The viewer refreshes saved changes automatically. Camera control is manual unless browser control is available. Do not claim to have seen the result without inspecting it.
- Keep personal models and generated exports local unless explicitly requested.
