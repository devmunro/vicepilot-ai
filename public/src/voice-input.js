/** Browser speech recognition is optional; typing works on every supported browser. */
export function installVoiceInput({button,input,status,form}){
 const API=window.SpeechRecognition||window.webkitSpeechRecognition;
 let active=null,accepted=false;
 if(!API){button.disabled=true;button.title='Speech recognition is unavailable in this browser. Type a command instead.';return;}
 button.addEventListener('click',()=>{
   if(active){active.stop();return;}
   if(!accepted){accepted=window.confirm('Allow browser speech recognition? Your browser may process audio using its speech service. VicePilot does not store audio. You can type instead.');if(!accepted)return;}
   const rec=new API();active=rec;rec.lang='en-GB';rec.continuous=false;rec.interimResults=false;rec.maxAlternatives=1;
   let submitted=false;
   const idle=()=>{active=null;button.setAttribute('aria-pressed','false');button.setAttribute('aria-label','Speak game command');};
   rec.onstart=()=>{status.textContent='Listening…';button.setAttribute('aria-pressed','true');button.setAttribute('aria-label','Stop listening');};
   rec.onresult=e=>{if(submitted)return;const transcript=e.results?.[0]?.[0]?.transcript?.trim();if(transcript){submitted=true;input.value=transcript.slice(0,500);status.textContent='Heard: '+input.value;form.requestSubmit();}};
   rec.onerror=()=>{status.textContent='Speech unavailable. Try typing your command.';idle();};
   rec.onend=()=>{if(!submitted&&status.textContent==='Listening…')status.textContent='No speech heard. Tap again or type.';idle();};
   try{rec.start()}catch{status.textContent='Cannot start speech recognition. Try typing.';idle();}
 });
}
