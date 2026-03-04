// AWS Lambda entry point
// Async handler required for automerge WASM initialization
exports.handler = async (event, context) => {
    const func = require('./function');
    return func.handler(event, context);
};
