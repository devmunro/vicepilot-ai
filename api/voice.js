import runtime from '../vercel-private.mjs';
export default {fetch: (request)=>runtime.voice(request)};
