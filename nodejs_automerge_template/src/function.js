const Inspector = require('./Inspector');
const fs = require('fs');

// /tmp persists across warm Lambda invocations, same as the container UUID trick.
const COUNTER_PATH = '/tmp/counter.automerge';

exports.handler = async (event, context) => {
    const inspector = new Inspector();
    inspector.inspectAll();

    // Use @automerge/automerge directly for a stable save/load API.
    // This avoids automerge-repo's version-specific DocHandle async loading API
    // while still using Automerge's full CRDT change history under the hood.
    const A = await import('@automerge/automerge');

    let doc;
    if (fs.existsSync(COUNTER_PATH)) {
        // Warm instance: restore the persisted document from /tmp.
        const bytes = new Uint8Array(fs.readFileSync(COUNTER_PATH));
        doc = A.load(bytes);
        doc = A.change(doc, d => { d.count += 1; });
    } else {
        // Cold start: create a fresh document and set the counter to 1.
        doc = A.init();
        doc = A.change(doc, d => { d.count = 1; });
    }

    // Persist the full document (including change history) for the next warm invocation.
    fs.writeFileSync(COUNTER_PATH, Buffer.from(A.save(doc)));

    inspector.addAttribute("count", doc.count);
    inspector.addAttribute("message", "Automerge echo: count=" + doc.count);

    inspector.inspectAllDeltas();
    return inspector.finish();
};
