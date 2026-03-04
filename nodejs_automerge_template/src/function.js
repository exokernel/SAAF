const Inspector = require('./Inspector');

exports.handler = async (event, context) => {
    // SAAF inspector tracks cold starts, memory, CPU, and other platform telemetry
    const inspector = new Inspector();
    inspector.inspectAll();

    // Dynamic import is required because @automerge/automerge-repo is an ESM-only
    // package and cannot be loaded with require() from a CommonJS module.
    // Dynamic import() works in both CommonJS and ESM contexts.
    const { Repo } = await import('@automerge/automerge-repo');

    // Create an in-memory Repo with no network peers and no storage adapter.
    // Without a storage adapter, documents exist only for the lifetime of this
    // invocation. This is intentional for this proof-of-concept.
    const repo = new Repo({
        network: [],
    });

    // Create a new automerge document with a hardcoded initial state.
    // In a real app this would be loaded from storage or received over the network.
    const handle = repo.create({ count: 0 });

    // Apply a change to the document using automerge's CRDT change tracking.
    // Every call to handle.change() produces an immutable, mergeable change record.
    handle.change(doc => {
        doc.count += 1;
    });

    // Read back the current document state.
    // No await needed here — the doc is synchronously available since we just
    // created and changed it in the same invocation with no async storage involved.
    const doc = handle.doc();
    const count = doc.count;

    // Add the automerge result to the SAAF response alongside platform telemetry
    inspector.addAttribute("count", count);
    inspector.addAttribute("message", "Automerge echo: count=" + count);

    // Capture deltas (CPU, memory changes during execution) and return
    inspector.inspectAllDeltas();
    return inspector.finish();
};
