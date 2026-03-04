# Plan: Node.js Automerge-Repo Lambda with WebSocket Echo

The goal is two incremental milestones: **(1)** get a clean Node.js Lambda with SAAF instrumentation working (mirroring the Java baseline), then **(2)** layer in `automerge-repo` to load a hardcoded counter document, apply an incoming increment, and echo the updated state back over WebSocket. All lives inside the exoSAAF repo on a new branch.

---

## Phase 1 — SAAF Node.js Lambda (baseline)

1. Create `nodejs_automerge_template/` at the repo root, mirroring the layout of `nodejs_template/`:
   ```
   nodejs_automerge_template/
     src/
       index.js       ← AWS Lambda entry point
       function.js    ← user logic
       Inspector.js   ← copied from nodejs_template/src/Inspector.js
     deploy/
       config.json    ← adapted from nodejs_template/deploy/config.json
   ```

2. Copy `nodejs_template/src/Inspector.js` verbatim — no changes needed.

3. Write `src/index.js` as an `async` handler from the start (required for automerge WASM init later):
   ```js
   exports.handler = async (event, context) => {
       return (require('./function'))(event, context);
   };
   ```
   This is a minor upgrade from `platforms/aws/index.js` in the existing template which uses the callback style.

4. Write `src/function.js` using the same SAAF pattern as `nodejs_template/src/function.js`:
   `new Inspector() → inspectAll() → addAttribute("message", ...) → inspectAllDeltas() → finish()`

5. Run `npm init -y` and `npm install uuid` in `src/` (matching `nodejs_template/src/package.json`), then zip the contents for upload.

6. In the AWS Console, create a new Lambda (Node.js 20.x, handler `index.handler`), upload the zip, and test with `{ "name": "Bob" }` — confirm SAAF telemetry keys in the response.

7. Create a simple HTTP API Gateway trigger and test with `curl`, mirroring what `callservice.sh` does for the Java function.

8. Add a `deploy/config.json` (adapted from `nodejs_template/deploy/config.json`) recording the function name and test payload for reference.

---

## Phase 2 — Add automerge-repo + counter document

9. `npm install @automerge/automerge-repo` in `src/` — this pulls in `@automerge/automerge` including its WASM binary; the entire `node_modules/` must be zipped.

10. Update `src/function.js` to:
    - `require` `Repo` and `MemoryStorageAdapter` from `@automerge/automerge-repo`
    - Instantiate `new Repo({ storage: new MemoryStorageAdapter(), network: [] })` — no peers, no network
    - `repo.create()` with initial doc `{ count: 0 }`; immediately call `handle.change(d => { d.count += 1; })` to increment
    - Read back `handle.doc().count` and pass it to `inspector.addAttribute("count", ...)`
    - The handler must be `async` and `await` the handle's `doc()` (automerge-repo uses promises for doc readiness)

11. Rebuild the zip and re-upload. Test — confirm `count: 1` in the JSON response alongside SAAF telemetry.

---

## Phase 3 — WebSocket API Gateway + echo

12. Update `src/index.js` to route on `event.requestContext.routeKey`:
    - `$connect` / `$disconnect` → `return { statusCode: 200 }`
    - `$default` → call `function.js` and post the result back over the connection

13. In `function.js`, for the `$default` route: parse `event.body` for an `increment` value, apply that many `handle.change()` increments, then use `@aws-sdk/client-apigatewaymanagementapi` (pre-bundled in Lambda runtime — no install needed) with `PostToConnectionCommand` to send the updated doc state back to the caller identified by `event.requestContext.connectionId`. The Management API endpoint URL is `https://${event.requestContext.domainName}/${event.requestContext.stage}`.

14. In the AWS Console, create a **WebSocket API** with routes `$connect`, `$disconnect`, `$default` all pointing to the Lambda. Add `execute-api:ManageConnections` to the Lambda's IAM execution role via an inline policy.

15. Deploy to a stage (e.g., `dev`) and note the `wss://` URL; add it to `deploy/config.json` for reference.

---

## Verification

Install `wscat` locally:
```sh
npm install -g wscat
wscat -c "wss://<api-id>.execute-api.<region>.amazonaws.com/dev"
> {"increment": 1}
< { "count": 1, "message": "...", "runtime": ..., ... }   # SAAF + automerge output
```

Each send should return `count: 1` — proving stateless per-invocation behavior (the hardcoded doc always starts at 0).

---

## Decisions

- New `nodejs_automerge_template/` directory to preserve the general-purpose `nodejs_template/` as a clean baseline.
- `async` handler from Phase 1 — avoids a second refactor when WASM is introduced.
- `MemoryStorageAdapter` + no network adapters — minimal `Repo` config that proves the library loads and runs without needing peers or persistence.
- AWS SDK v3 Management API is pre-bundled in Lambda runtime — no extra bundle size for the WebSocket send-back.
