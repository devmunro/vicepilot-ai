import runtime from '../vercel-private.mjs';
export default {fetch: (request)=>runtime.unlock(request)};
