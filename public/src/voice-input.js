/** Browser speech recognition drafts editable text; only the user can send it. */
export function installVoiceInput({button,input,status,form}){
 const API=window.SpeechRecognition||window.webkitSpeechRecognition;
 let active=null;
 const reset=()=>{active=null;button.setAttribute('aria-pressed','false');button.setAttribute('aria-label','Speak game command');button.dataset.recording='false';};
 const inform=message=>{status.textContent=message;};
 const fallback=message=>{reset();inform(message);input.focus();};
 if(!API){button.dataset.unavailable='true';button.title='Browser speech recognition unavailable. Use your phone keyboard microphone or type.';}
 button.addEventListener('click',()=>{
   if(!API){fallback('Use your keyboard microphone or type instead.');return;}
   if(active){const rec=active;rec.stopping=true;inform('Finishing speech…');try{rec.stop()}catch{reset();inform('Edit your text, then Send.');}return;}
   let rec;
   try{rec=new API();}catch{fallback('Cannot start your microphone. Type or use the keyboard microphone.');return;}
   active=rec;rec.lang='en-GB';rec.continuous=true;rec.interimResults=true;rec.maxAlternatives=1;
   let heard=false,finished=false;
   button.dataset.recording='true';button.setAttribute('aria-pressed','true');button.setAttribute('aria-label','Stop recording');
   inform('Starting microphone…');
   rec.onstart=()=>{if(active===rec)inform('Listening… tap to stop');};
   rec.onresult=e=>{
     if(active!==rec||finished)return;
     const segments=[];
     for(let i=0;i<(e.results?.length||0);i++){const word=e.results[i]?.[0]?.transcript?.trim();if(word)segments.push(word);}
     const draft=segments.join(' ').slice(0,500);
     if(draft){heard=true;input.value=draft;inform(rec.stopping?'Finishing speech…':'Listening… tap to stop');}
   };
   rec.onerror=e=>{
     if(active!==rec)return;
     finished=true;const messages={'not-allowed':'Microphone blocked. Allow mic access in browser settings, or type.','service-not-allowed':'Speech service unavailable. Use the keyboard microphone or type.','audio-capture':'No microphone found. Type or use your phone keyboard.','network':'Speech connection failed. Try again or use the keyboard microphone.','no-speech':'No speech heard. Tap the microphone again or type.','aborted':'Recording stopped. Edit your text, then Send.'};
     fallback(messages[e?.error]||'Speech unavailable. Try typing or the keyboard microphone.');
   };
   rec.onend=()=>{if(active!==rec)return;finished=true;reset();inform(heard?'Edit your text, then Send.':'No speech heard. Tap again or type.');};
   try{rec.start()}catch{finished=true;fallback('Cannot start the microphone. Type or use the keyboard microphone.');}
 });
 // Do not let late speech events modify text after the user explicitly edits or sends.
 function cancelListening(){if(!active)return;const rec=active;reset();try{rec.abort()}catch{try{rec.stop()}catch{}}}
 input.addEventListener('input',()=>{if(active){cancelListening();inform('Edit your text, then Send.');}});
 form.addEventListener('submit',cancelListening,true);
 return ()=>{cancelListening();inform('Edit your text, then Send.');};
}
