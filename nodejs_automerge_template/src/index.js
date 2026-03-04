/**
 * AWS Lambda entry point for nodejs_automerge_template.
 *
 * Uses an async handler from the start so that Phase 2 (automerge WASM
 * initialization) can be awaited without any refactoring.
 */
exports.handler = async (event, context) => {
    return (require('./function'))(event, context);
};
