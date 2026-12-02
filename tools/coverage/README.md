# Powderline authored coverage

With Node.js 24 and npm, run from the repository root:

    npm --prefix tools/coverage ci --ignore-scripts --no-audit --no-fund
    npm --prefix tools/coverage run coverage

To save the report to a chosen path, pass its absolute path after `--`. Istanbul instruments the sole authored application source, `game.ts`, in an isolated Node VM. It does not count the generated `game.js` twice or include tooling scripts. Tests drive keyboard and touch handlers, frame progression, the yeti chase, restart, and record persistence with deterministic clock and random inputs. Canvas and browser APIs are fixtures, so these tests do not establish browser compatibility or visual fidelity. The ordinary repository tests and build remain separate.
