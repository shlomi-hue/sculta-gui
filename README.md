# Sculta GUI

A local browser interface for [Sculta](https://github.com/wrong-nebula/sculta).
Inspect a part in Three.js, edit numeric parameters or Sculta-Pipe source,
and export STL or 3MF. A local Node.js server runs the native CLI. The
browser and your editor or coding agent share the same file on disk.

## Start with Codex or Claude Code

Open this folder in a local coding agent with terminal access and ask:

> Check the setup, ask me before any downloads, run the tests and open Sculta GUI.
> Tell me the dimensions of the current part without changing it.

The agent and GUI share a saved file. Apply any browser edits before asking
the agent to make a change. The agent cannot see an unsaved draft on disk.

## Local setup

1. Use Node.js 24 and run `npm ci` from the repository root.
2. Get the CLI for your platform from the [Sculta v0.4.7 release](https://github.com/wrong-nebula/sculta/releases/tag/v0.4.7).
   Check the archive against the corresponding release checksum, then extract
   the executable to `.tools/sculta` under the repository root. On macOS
   or Linux, use `chmod +x .tools/sculta` if needed. Tested on Apple Silicon.
3. Run `npm run doctor`, then `npm test` and `npm run launch`. The launcher
   starts or reuses this checkout's server and opens http://127.0.0.1:4173.
   Keep the original terminal running. Press Ctrl+C there to stop it.
   Use `npm run launch -- --no-open` to open the URL yourself in a WebGL2
   browser. The launcher never installs software. For development, `npm run dev` restarts Node on server changes.
   Refresh the browser after client changes.

Use only trusted models on your own machine. The server writes to
`models/plate.sculta` and has no authentication. Keep it on loopback.
No API credentials or agent integration are required.

## Working together

1. Open the GUI. Ask the agent in this project to edit models/plate.sculta
   and run npm test. Give dimensions, tolerances, hardware and print orientation.
2. Save each meaningful iteration. The browser polls about once a second.
   Expand Build activity to inspect changed lines, engine output and print lint.
   Activity lasts until refresh. It cannot identify who changed the file.
3. Edit numeric constants in Parameters or the full script in Source.
   Apply & rebuild validates before writing. Reload discards the draft.
   If another edit lands, copy your draft before reloading and merging.
   Use Git commits for milestones. The GUI does not commit automatically.
4. Inspect from preset views, orbit, pan, zoom or toggle wireframe. Export
   3MF for explicit millimetres or STL with slicer import set to mm.
   Check sliced layers, walls, hole fit, orientation and supports before printing.

## Scope

One trusted local [Sculta-Pipe](https://github.com/wrong-nebula/sculta/blob/v0.4.7/docs/reference/language-and-formats.md)
file, one named solid, Z up, mm. Use underscore-prefixed intermediate meshes.
Simple single-line numeric assignments become controls, including unitless values.
The CLI runs twice per change, once per format, with strict checks, filesystem
imports disabled and an eight-second timeout per run. Keep scripts deterministic.
The viewer centers the STL for inspection without altering exported coordinates.
Failed external builds leave any previous preview labelled and disable downloads.
A watertight result alone cannot establish manufacturability.
