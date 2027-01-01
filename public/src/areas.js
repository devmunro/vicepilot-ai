/** Named zoom extents from GTADB.ORG gtageolib administrative polygons, CC BY 4.0. */
import {normalizeVoice} from './voice.js';
export function parseAreaZoom(input,areas){
 const s=normalizeVoice(input);
 if(/^(?:zoom in|zoom out)$/.test(s))return {delta:s==='zoom in'?0.5:-0.5};
 const m=s.match(/^(?:zoom (?:into|in to|in on|to)|focus (?:on|in)|take me to|go to|show me the area of) (?:the )?(.+)$/);
 if(!m)return null;
 const name=m[1].replace(/^the /,'');
 const area=areas.find(a=>normalizeVoice(a.name)===name);
 if(area)return {area};
 // Explicit zoom commands may clarify instead of being misparsed as a named pin.
 if(/^zoom\b/.test(s)&&!name.endsWith(' county'))return {message:'I could not find that mapped area. Try Vice City or Port Gellhorn.'};
 return null;
}
