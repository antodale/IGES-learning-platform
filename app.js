const $=s=>document.querySelector(s), STORE="spanish-trainer-v3";
const GROUPS=["Tutte le parole","Substantive","Adjektive","Verben","Adverbien","Präpositionen","Pronomen","Konjunktionen","Sonstige Ausdrücke"];
const GROUP_LABELS={"Tutte le parole":"Tutte le parole","Substantive":"Sostantivi","Adjektive":"Aggettivi","Verben":"Verbi","Adverbien":"Avverbi","Präpositionen":"Preposizioni","Pronomen":"Pronomi","Konjunktionen":"Congiunzioni","Sonstige Ausdrücke":"Altre espressioni"};
const THEMES=[...new Set(VOCAB.flatMap(v=>v.themes))].sort((a,b)=>a.localeCompare(b,"it"));
const TENSES={presente:"Presente",perfecto:"Pretérito perfecto",indefinido:"Pretérito indefinido",imperfecto:"Pretérito imperfecto",pluscuamperfecto:"Pluscuamperfecto",futuroProximo:"Futuro próximo",futuro:"Futuro simple",condicional:"Condicional simple",subjuntivo:"Presente de subjuntivo",subjuntivoPerfecto:"Pretérito perfecto de subjuntivo",subjuntivoImperfecto:"Imperfecto de subjuntivo",subjuntivoPluscuamperfecto:"Pluscuamperfecto de subjuntivo",condicionalCompuesto:"Condicional compuesto",imperativoAfirmativo:"Imperativo afirmativo",imperativoNegativo:"Imperativo negativo"};
const PERSONS=["yo","tú","él/ella/usted","nosotros/as","vosotros/as","ellos/ellas/ustedes"], IMPPERSONS=["tú","usted","nosotros/as","vosotros/as","ustedes"];
const SENTENCES=[
["Hoy tengo mucho trabajo.","Oggi ho molto lavoro."],["Ayer fuimos al cine.","Ieri siamo andati al cinema."],["Cuando era pequeño, vivía cerca del mar.","Quando ero piccolo, vivevo vicino al mare."],["Mañana voy a llamar a mi hermana.","Domani chiamerò mia sorella."],["No creo que él tenga razón.","Non credo che abbia ragione."],["¿Puedes venir un momento?","Puoi venire un momento?"],["Si tuviera más tiempo, aprendería italiano.","Se avessi più tempo, imparerei l'italiano."],["Ya hemos comido.","Abbiamo già mangiato."],["Dime la verdad.","Dimmi la verità."],["Espero que estés bien.","Spero che tu stia bene."],["Nunca había visto algo así.","Non avevo mai visto una cosa del genere."],["Cuando llegues, avísame.","Quando arrivi, avvisami."],
["¿Dónde está la estación?","Dov'è la stazione?"],["Estoy buscando mis llaves.","Sto cercando le mie chiavi."],["Mi hermano trabaja en Madrid.","Mio fratello lavora a Madrid."],["¿Qué quieres beber?","Che cosa vuoi bere?"],["No sé qué decir.","Non so cosa dire."],["Tenemos que salir ahora.","Dobbiamo uscire adesso."],["A veces voy al gimnasio después del trabajo.","A volte vado in palestra dopo il lavoro."],["El sábado pasado conocí a tus amigos.","Sabato scorso ho conosciuto i tuoi amici."],["Mientras cocinaba, escuchaba música.","Mentre cucinavo, ascoltavo musica."],["¿Has terminado ya?","Hai già finito?"],["Esta noche vamos a cenar fuera.","Stasera andiamo a cenare fuori."],["Mañana hará buen tiempo.","Domani farà bel tempo."],["Me gustaría aprender otra lengua.","Mi piacerebbe imparare un'altra lingua."],["Es posible que lleguen tarde.","È possibile che arrivino tardi."],["Quiero que me digas la verdad.","Voglio che tu mi dica la verità."],["Si pudiera, viajaría más.","Se potessi, viaggerei di più."],["No te preocupes por eso.","Non preoccuparti di questo."],["Pon el libro sobre la mesa.","Metti il libro sul tavolo."],["Ayer no pude llamarte.","Ieri non sono riuscito a chiamarti."],["Cuando vivíamos aquí, íbamos a menudo a la playa.","Quando vivevamo qui, andavamo spesso in spiaggia."],["¿A qué hora empieza la película?","A che ora comincia il film?"],["Estoy pensando en cambiar de trabajo.","Sto pensando di cambiare lavoro."],["Depende de cuánto cueste.","Dipende da quanto costa."],["Sueño con vivir cerca del mar.","Sogno di vivere vicino al mare."],["Hablé con ella ayer.","Ho parlato con lei ieri."],["Dejé de fumar hace dos años.","Ho smesso di fumare due anni fa."],["No olvides comprar pan.","Non dimenticare di comprare il pane."],["¿Te acuerdas de aquel día?","Ti ricordi di quel giorno?"],["Tengo ganas de descansar.","Ho voglia di riposarmi."],["Antes salíamos todos los viernes.","Prima uscivamo tutti i venerdì."],["Cuando tengas tiempo, llámame.","Quando avrai tempo, chiamami."],["Ojalá podamos vernos pronto.","Spero che possiamo vederci presto."],["No sabía que estabas aquí.","Non sapevo che fossi qui."],["Ya había salido cuando llamaste.","Ero già uscito quando hai chiamato."],["¿Me puedes ayudar con esto?","Mi puoi aiutare con questo?"],["La semana que viene tendremos más tiempo.","La settimana prossima avremo più tempo."],["Si me lo hubieras dicho, habría venido.","Se me l'avessi detto, sarei venuto."],["Quiero hablar contigo.","Voglio parlare con te."],["No creo que sea una buena idea.","Non credo che sia una buona idea."]
];
const VERB_PREPS=[
["pensar en algo","pensare a qualcosa","Estoy pensando en el viaje.","Sto pensando al viaggio."],["soñar con algo","sognare qualcosa","Sueño con una casa grande.","Sogno una casa grande."],["depender de algo","dipendere da qualcosa","Todo depende del tiempo.","Tutto dipende dal tempo."],["hablar con alguien","parlare con qualcuno","Hablo con mi hermana.","Parlo con mia sorella."],["hablar de algo","parlare di qualcosa","Hablamos de música.","Parliamo di musica."],["empezar a hacer algo","cominciare a fare qualcosa","Empiezo a estudiar.","Comincio a studiare."],["dejar de hacer algo","smettere di fare qualcosa","Dejó de trabajar.","Ha smesso di lavorare."],["aprender a hacer algo","imparare a fare qualcosa","Aprendo a conducir.","Imparo a guidare."],["tratar de hacer algo","cercare di fare qualcosa","Trato de entender.","Cerco di capire."],["acordarse de algo","ricordarsi di qualcosa","Me acuerdo de ti.","Mi ricordo di te."],["olvidarse de algo","dimenticarsi di qualcosa","Me olvidé de la cita.","Mi sono dimenticato dell'appuntamento."],["tener ganas de hacer algo","avere voglia di fare qualcosa","Tengo ganas de viajar.","Ho voglia di viaggiare."],["pensar en alguien","pensare a qualcuno","Pienso en mis amigos.","Penso ai miei amici."],["consistir en algo","consistere in qualcosa","El trabajo consiste en ayudar.","Il lavoro consiste nell'aiutare."],["acabar de hacer algo","aver appena fatto qualcosa","Acabo de llegar.","Sono appena arrivato."],["volver a hacer algo","fare di nuovo qualcosa","Voy a volver a intentarlo.","Proverò di nuovo."]
];
const PREPS=[
["a + el","al","Voy ___ cine.","Voy al cine."],["de + el","del","Vengo ___ trabajo.","Vengo del trabajo."],["a + la","a la","Vamos ___ playa.","Vamos a la playa."],["de + la","de la","Vengo ___ universidad.","Vengo de la universidad."],["en + el","en el","Está ___ jardín.","Está en el jardín."],["por + el","por el","Pasamos ___ puente.","Pasamos por el puente."],["con + el","con el","Voy ___ coche.","Voy con el coche."],["a + los","a los","Llamo ___ chicos.","Llamo a los chicos."],["de + las","de las","La puerta ___ habitaciones.","La puerta de las habitaciones."],["a + las","a las","Llegamos ___ ocho.","Llegamos a las ocho."]
];
let state={lastInput:"",profile:"Utente 1",group:GROUPS[0],theme:"Tutti i temi",mode:"all",index:0,show:false,query:"",page:"learn",direction:"it-es",lastResult:null,grammarFilter:"all",conjFilter:"all",savedTraining:false,savedOrder:[],reviewHoldId:null,reviewNextId:null,tenseFilters:[],sentenceTenseFilters:[],keepFocus:false};
let db=JSON.parse(localStorage.getItem(STORE)||localStorage.getItem("spanish-trainer-v2")||"{}"); if(!Object.keys(db).length)db["Utente 1"]={done:{},wrong:[],skipped:[],conjWrong:[],sentenceWrong:[],prepWrong:[],saved:[]}; for(const p of Object.values(db)){p.done=p.done||{};p.wrong=p.wrong||[];p.skipped=p.skipped||[];p.conjWrong=p.conjWrong||[];p.sentenceWrong=p.sentenceWrong||[];p.prepWrong=p.prepWrong||[];p.saved=p.saved||[];}
let currentId=null,quiz=null,sentenceIndex=0,prepIndex=0,verbPrepIndex=0;
function profileData(){if(!db[state.profile])db[state.profile]={done:{},wrong:[],skipped:[],conjWrong:[],sentenceWrong:[],prepWrong:[],saved:[]};return db[state.profile]}
function save(){localStorage.setItem(STORE,JSON.stringify(db))}
function esc(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function shuffle(a){let x=[...a];for(let i=x.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[x[i],x[j]]=[x[j],x[i]];}return x}
function speak(t){if("speechSynthesis"in window){speechSynthesis.cancel();let u=new SpeechSynthesisUtterance(t);u.lang="es-ES";speechSynthesis.speak(u)}}
function clean(s){return String(s??"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[’‘]/g,"'").toLowerCase().replace(/[¿?¡!,.;:]/g," ").replace(/\s+/g," ").trim()}
function matches(input,answers){let x=clean(input);return answers.some(a=>clean(a)===x)}
function formsOf(s){return String(s||"").split(/\s*[,;]\s*/).map(x=>x.trim()).filter(Boolean)}
function singularOf(s){return formsOf(s)[0]||String(s||"").trim()}
function pluralOf(s){return formsOf(s).slice(1).join(", ")}
function feminineOf(s){let x=singularOf(s);if(/o$/i.test(x))return x.slice(0,-1)+"a";return x}
function acceptedFor(v,direction){
 let raw=direction==="it-es"?v.es:v.it,one=singularOf(raw),out=[one];
 let noArticle=one.replace(/^(el|la|los|las|un|una|il|lo|l'|gli|le|i|un'|uno)\s*/i,"");
 if(noArticle&&noArticle!==one)out.push(noArticle);
 return [...new Set(out)];
}
function grammarTag(sentence){
 const s=sentence.toLowerCase();
 if(/\b(había|habías|habíamos|habían|habíais)\b/.test(s))return "pluscuamperfecto";
 if(/\b(he|has|ha|hemos|habéis|han)\s+\w+/.test(s))return "perfecto";
 if(/\b(voy|vas|va|vamos|vais|van) a \w+/.test(s))return "futuroProximo";
 if(/\b(fui|fuiste|fue|fuimos|fueron|tuve|tuvo|pude|pudo|hice|hizo|dije|dijo|conocí|hablé|dejé)\b/.test(s))return "indefinido";
 if(/\b(era|éramos|estaba|estábamos|vivía|vivíamos|tenía|teníamos|podía|podíamos|salíamos|escuchaba|cocinaba)\b/.test(s))return "imperfecto";
 if(/\b(sería|serías|tendría|podría|viajaría|aprendería|habría)\b/.test(s))return "condicional";
 if(/\b(haya|hayas|hayamos|hayan)\s+\w+/.test(s))return "subjuntivoPerfecto";
 if(/\b(tuviera|tuvieras|pudiera|pudieras|hubiera|hubieras|viajaría)\b/.test(s))return "subjuntivoImperfecto";
 if(/\b(sea|estés|tenga|vengas|lleguen|digas|podamos)\b/.test(s)||/no creo que|quiero que|es posible que|ojalá|espero que/.test(s))return "subjuntivo";
 if(/\b(hará|tendremos|llamaré|será|podrá)\b/.test(s))return "futuro";
 return "presente";
}
function conjunctionKind(v){
 const s=(v.es+" "+v.it).toLowerCase();
 if(/si |se /.test(s))return "condizionali";
 if(/porque|perché|ya que|poiché/.test(s))return "causali";
 if(/cuando|mentre|mentre|appena/.test(s))return "temporali";
 if(/aunque|anche se|sebbene/.test(s))return "concessive";
 if(/y |e |o |u |pero|ma |né |ni /.test(s))return "coordinanti";
 return "subordinanti";
}
function list(){let p=profileData();let result=VOCAB.filter(v=>(!state.savedTraining||p.saved.includes(v.id))&&(state.group===GROUPS[0]||v.group===state.group)&&(state.theme==="Tutti i temi"||v.themes.includes(state.theme))&&(!state.query||[v.es,v.it,v.de].join(" ").toLowerCase().includes(state.query.toLowerCase()))&&(state.mode==="all"||(state.mode==="wrong"&&(p.wrong.includes(v.id)||state.reviewHoldId===v.id))||(state.mode==="skipped"&&p.skipped.includes(v.id))));if(state.savedTraining&&state.savedOrder.length){let order=new Map(state.savedOrder.map((id,i)=>[id,i]));result.sort((a,b)=>(order.get(a.id)??999999)-(order.get(b.id)??999999));}return result}
function setPage(page){state.savedTraining=false;state.page=page;["learnPage","sentencesPage","conjPage","grammarPage","prepsPage","savedPage"].forEach((id,i)=>{$("#"+id).hidden=["learn","sentences","conj","grammar","preps","saved"][i]!==page});["navLearn","navSentences","navConj","navGrammar","navPreps","navSaved"].forEach((id,i)=>$("#"+id).classList.toggle("navactive",["learn","sentences","conj","grammar","preps","saved"][i]===page));render()}
function renderSaved(){
 const p=profileData(),items=VOCAB.filter(v=>p.saved.includes(v.id));
 $("#savedContent").innerHTML=`<div class="panel"><div class="savedhead"><div><h2>Parole salvate</h2><p class="muted">${items.length} parole nei segnalibri</p></div><button class="primary" id="trainSaved" ${items.length?"":"disabled"}>Mescola e allena</button></div>${items.length?items.map(v=>`<div class="savedrow"><div><b>${esc(v.it)}</b><span>${esc(v.es)}</span><small>${esc(v.de)}</small></div><button class="secondary unsave" data-unsave="${esc(v.id)}">Rimuovi</button></div>`).join(""):`<p>Non hai ancora salvato parole. Usa «Segna» sulle schede per aggiungerle qui.</p>`}</div>`;
 $("#trainSaved")?.addEventListener("click",()=>{state.savedTraining=true;state.savedOrder=shuffle([...p.saved]);state.page="learn";state.mode="all";state.group=GROUPS[0];state.theme="Tutti i temi";state.query="";state.index=0;currentId=null;state.show=false;
  state.page="learn";["learnPage","sentencesPage","conjPage","grammarPage","prepsPage","savedPage"].forEach((id,i)=>{$("#"+id).hidden=i!==0});["navLearn","navSentences","navConj","navGrammar","navPreps","navSaved"].forEach((id,i)=>$("#"+id).classList.toggle("navactive",i===0));renderLearn();});
 document.querySelectorAll("[data-unsave]").forEach(b=>b.onclick=()=>{let id=b.dataset.unsave;profileData().saved=profileData().saved.filter(x=>x!==id);save();renderSaved()});
}
function render(){
 $("#profile").innerHTML=Object.keys(db).map(n=>`<option ${n===state.profile?"selected":""}>${esc(n)}</option>`).join("");
 $("#group").innerHTML=GROUPS.map(g=>`<option value="${esc(g)}" ${g===state.group?"selected":""}>${esc(GROUP_LABELS[g]||g)}</option>`).join("");
 $("#theme").innerHTML=`<option value="Tutti i temi">Tutti i temi</option>`+THEMES.map(t=>`<option value="${esc(t)}" ${t===state.theme?"selected":""}>${esc(t)}</option>`).join("");$("#search").value=state.query;$("#mode").value=state.mode;
 let cf=$("#conjFilter");if(cf){cf.value=state.conjFilter;cf.closest("label").hidden=state.group!=="Konjunktionen";}
 if(state.page==="learn")renderLearn();if(state.page==="sentences")renderSentence();if(state.page==="conj")renderConjHome();if(state.page==="grammar")renderGrammar();if(state.page==="preps")renderPrepsPage();if(state.page==="saved")renderSaved();
}
function renderLearn(){
 const savedScroll=window.scrollY;const hadInputFocus=document.activeElement?.id==="answer";
 let arr=list(),p=profileData();
 if(state.group==="Konjunktionen"&&state.conjFilter!=="all")arr=arr.filter(v=>conjunctionKind(v)===state.conjFilter);
 $("#count").textContent=`${arr.length} parole · ${Object.keys(p.done).length} ripassate`;
 if(!arr.length){$("#card").innerHTML=`<div class="empty">Nessuna parola in questa selezione.<br>Modifica i filtri.</div>`;return}
 if(!arr.some(v=>v.id===currentId))currentId=arr[Math.min(state.index,arr.length-1)].id;
 let v=arr.find(x=>x.id===currentId)||arr[0];state.index=arr.indexOf(v);let verb=matchVerb(v);
 let source=state.direction==="it-es"?v.it:v.es,target=state.direction==="it-es"?v.es:v.it;
 let sourceSing=singularOf(source),targetSing=singularOf(target),targetPlural=pluralOf(target);
 let adjFem=v.group==="Adjektive"?feminineOf(state.direction==="it-es"?v.es:v.it):"";
 let targetLabel=state.direction==="it-es"?"ESPAÑOL":"ITALIANO",promptLabel=state.direction==="it-es"?"ITALIANO":"ESPAÑOL";
 let extras=(v.group==="Substantive"&&targetPlural)?`<span class="inline-extra">Plurale: ${esc(targetPlural)}</span>`:"";
 if(v.group==="Adjektive"&&adjFem&&adjFem!==targetSing)extras+=`<span class="inline-extra feminine">${esc(adjFem)}</span>`;
 let related= v.group==="Verben" ? VERB_PREPS.filter(x=>x[0].split(" ")[0]===singularOf(v.es).split(" ")[0]) : [];
 let prepHtml=related.length?`<div class="verb-preps-hint"><small>PREPOSIZIONI DA IMPARARE CON IL VERBO</small>${related.map(x=>`<p><b>${esc(x[0])}</b> · ${esc(x[1])}</p>`).join("")}</div>`:"";
 let verbOverview=verb?`<details class="quickconj"><summary>Coniugazione rapida · ${esc(verb)}</summary>${verbTable(verb,true)}</details>`:"";
 let saved=p.saved.includes(v.id);
 $("#card").className=state.lastResult===null?"":"resultcard "+(state.lastResult?"is-correct":"is-wrong");
 $("#card").innerHTML=`<div class="cardtop"><span>${esc(GROUP_LABELS[v.group]||v.group)}</span><span>${state.index+1} / ${arr.length}</span></div>
 <div class="directionbar"><span>${promptLabel} → ${targetLabel}</span><div class="topcardactions"><button class="bookmark ${saved?"active":""}" id="bookmark">${saved?"★ Salvato":"☆ Segna"}</button><button class="directiontoggle" id="switchDirection">Inverti direzione</button></div></div>
 <div class="prompt">${esc(sourceSing)} <button class="sound prompt-sound" data-say="${esc(singularOf(v.es))}" aria-label="Ascolta la pronuncia">🔊</button></div><div class="dehint">TEDESCO · ${esc(v.de)}</div>
 <input id="answer" class="answer" autocomplete="off" autocapitalize="off" enterkeyhint="done" placeholder="${state.direction==="it-es"?"Traduci in spagnolo…":"Traduci in italiano…"}" ${state.show?"":""}>
 <div class="cardactions">${state.show?`<button class="primary" id="nextFromSolution">Prossima →</button>`:`<button class="primary" id="check">Verifica</button><button class="secondary" id="showSolution">Mostra soluzione</button>`}</div>
 ${state.show?`<div class="answerbox"><div class="solutionline"><small>${targetLabel}</small><div class="solutionvalues"><strong>${esc(targetSing)}</strong>${extras}</div><button class="sound vocab-sound" data-say="${esc(singularOf(v.es))}" aria-label="Ascolta">🔊</button></div><div class="entered-answer"><small>LA TUA RISPOSTA</small><span>${esc(state.lastInput||"—")}</span></div></div><div class="feedback ${state.lastResult===null?"neutral":state.lastResult?"good":"bad"}">${state.lastResult===null?"Soluzione mostrata.":state.lastResult?"Risposta corretta.":"Confronta la tua risposta con la soluzione."}</div>${prepHtml}`:""}
 ${verbOverview}
 ${state.show?"":`<div class="bottomnav"><button class="primary" id="nextBottom">Prossima →</button></div>`}`;
 $("#check")?.addEventListener("click",()=>checkWord(v));$("#showSolution")?.addEventListener("click",()=>revealWord(v));$("#nextBottom")?.addEventListener("click",nextWord);$("#nextFromSolution")?.addEventListener("click",nextWord);
 $("#bookmark").onclick=()=>{let saved=profileData().saved;if(saved.includes(v.id))profileData().saved=saved.filter(x=>x!==v.id);else saved.push(v.id);save();state.keepFocus=true;renderLearn()};
 $("#switchDirection").onclick=()=>{state.direction=state.direction==="it-es"?"es-it":"it-es";state.show=false;state.lastResult=null;state.lastInput="";state.keepFocus=true;renderLearn()};
 $("#answer")?.addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();checkWord(v)}});
 bindSounds();
 if(hadInputFocus||state.keepFocus){let field=$("#answer");if(field){field.focus({preventScroll:true});try{field.setSelectionRange(field.value.length,field.value.length)}catch(e){}}state.keepFocus=false;}
 window.scrollTo(0,savedScroll);
}
function matchVerb(v){if(v.group!=="Verben")return null;let raw=v.es.toLowerCase().trim().split(/[ ,;]/)[0].replace(/^(el|la)\s+/,"");return CONJUGATIONS[raw]?raw:null}

function verbTable(verb,compact=false){
 const entry=CONJUGATIONS[verb];
 if(!entry||!entry.forms)return `<p class="muted">Nessuna coniugazione disponibile.</p>`;
 const tenseKeys=Object.keys(entry.forms).filter(k=>k!=="participio"&&Array.isArray(entry.forms[k])&&((k.startsWith("imperativo")&&entry.forms[k].length===5)||entry.forms[k].length===6));
 const peopleFor=k=>k.startsWith("imperativo")?IMPPERSONS:PERSONS;
 return `<div class="verb-table ${compact?"compact-verbtable":""}">${tenseKeys.map(k=>{
  const people=peopleFor(k),forms=entry.forms[k];
  return `<details class="tensebox" ${k===tenseKeys[0]?"open":""}><summary>${esc(TENSES[k]||k)}</summary><div class="conjtable" role="table" aria-label="${esc(verb)} · ${esc(TENSES[k]||k)}">${forms.map((form,i)=>`<div class="conjtable-row" role="row"><span class="conj-person" role="cell">${esc(people[i])}</span><strong class="conj-form" role="cell">${esc(form)}</strong><button class="sound conj-audio" type="button" data-say="${esc(form)}" aria-label="Ascolta ${esc(form)}">🔊</button></div>`).join("")}</div></details>`;
 }).join("")}</div>`;
}
function checkWord(v){
 if(state.show)return;
 let input=$("#answer").value.trim(),expected=acceptedFor(v,state.direction);state.lastInput=input;
 let ok=matches(input,expected);let p=profileData();p.done[v.id]=true;
 if(ok){
   if(state.mode==="wrong"){
     let before=list(),idx=before.findIndex(x=>x.id===v.id);
     state.reviewNextId=before[(idx+1)%before.length]?.id||null;
     state.reviewHoldId=v.id;
   }
   p.wrong=p.wrong.filter(x=>x!==v.id);
 }else if(!p.wrong.includes(v.id))p.wrong.push(v.id);
 save();state.show=true;state.lastResult=ok;state.keepFocus=true;renderLearn();
}
function revealWord(v){if(state.show)return;state.lastInput=$("#answer").value.trim();state.show=true;state.lastResult=null;state.keepFocus=true;renderLearn()}
function mark(type,id){let p=profileData();if(!p[type].includes(id))p[type].push(id);save()}
function nextWord(){
 if(state.reviewHoldId)state.reviewHoldId=null;
 let a=list();if(!a.length){state.reviewNextId=null;renderLearn();return;}
 let next=state.reviewNextId&&a.find(v=>v.id===state.reviewNextId);
 state.reviewNextId=null;
 if(next){currentId=next.id;state.index=a.findIndex(v=>v.id===next.id);}
 else{let current=a.findIndex(v=>v.id===currentId);state.index=(current+1+a.length)%a.length;currentId=a[state.index].id;}
 state.show=false;state.lastResult=null;state.lastInput="";state.keepFocus=true;renderLearn();
}
function tenseOptions(v){return Object.keys(v.forms).filter(k=>k!=="participio"&&Array.isArray(v.forms[k])&&((k.startsWith("imperativo")&&v.forms[k].length===5)||v.forms[k].length===6)&&(!state.tenseFilters.length||state.tenseFilters.includes(k)))}
function randomQuestion(verb,allowed){let v=CONJUGATIONS[verb],ts=allowed.filter(t=>Array.isArray(v.forms[t])&&t!=="participio");if(!ts.length)return null;let t=ts[Math.floor(Math.random()*ts.length)],person=Math.floor(Math.random()*v.forms[t].length);return {verb,tense:t,person,answer:v.forms[t][person]}}
function startQuiz(verb){
 let available=tenseOptions(CONJUGATIONS[verb]);
 if(!available.length){alert("Seleziona almeno un tempo verbale disponibile per questo verbo.");return;}
 let q1=randomQuestion(verb,available),remaining=available.filter(t=>t!==q1?.tense);let q2=randomQuestion(verb,remaining.length?remaining:available);
 quiz={verb,allowed:[...available],questions:[q1,q2],step:0,answers:[]};renderQuiz();
}
function renderQuiz(){let q=quiz.questions[quiz.step],persons=q.tense.startsWith("imperativo")?IMPPERSONS:PERSONS;$("#conjContent").innerHTML=`<div class="panel"><div class="muted">VERIFICA CONIUGAZIONE · DOMANDA ${quiz.step+1} DI 2</div><h2>${esc(quiz.verb)}</h2><div class="quizprompt">${esc(TENSES[q.tense])} · ${esc(persons[q.person])}</div><input id="conjAnswer" class="quizinput" placeholder="Scrivi la forma…"><div class="rowbuttons"><button class="primary" id="submitConj">Verifica</button><button class="secondary" id="skipConj">Salta</button></div><div id="quizResult" class="quizresult"></div></div>`;$("#submitConj").onclick=()=>answerConj();$("#skipConj").onclick=()=>answerConj(true);$("#conjAnswer").onkeydown=e=>{if(e.key==="Enter"){e.preventDefault();answerConj()}}}
function answerConj(skip=false){let q=quiz.questions[quiz.step],input=skip?"":$("#conjAnswer").value.trim(),ok=clean(input)===clean(q.answer);quiz.answers.push({q,input,ok});if(!ok){let p=profileData();p.conjWrong.push({verb:q.verb,tense:q.tense,person:q.person,answer:q.answer});save()}quiz.step++;if(quiz.step<2)renderQuiz();else renderQuizResult()}
function renderQuizResult(){
 let rows=quiz.answers.map(a=>{let persons=a.q.tense.startsWith("imperativo")?IMPPERSONS:PERSONS;return `<div class="quiz-answer-row ${a.ok?"is-correct":"is-wrong"}"><b>${esc(TENSES[a.q.tense])} · ${esc(persons[a.q.person])}</b><span>La tua risposta: ${esc(a.input||"—")}</span><strong>${esc(a.q.answer)}</strong></div>`}).join("");
 $("#conjContent").innerHTML=`<div class="panel"><h2>Coniugazione: ${esc(quiz.verb)}</h2><p>Hai completato le due domande. Ecco la panoramica delle forme.</p>${rows}${verbTable(quiz.verb)}<div class="rowbuttons"><button class="primary" id="againQuiz">Altre due domande</button><button class="secondary" id="backVerbs">Tutti i verbi</button></div></div>`;
 $("#againQuiz").onclick=()=>startQuiz(quiz.verb);$("#backVerbs").onclick=()=>renderConjHome();bindSounds();
}
function renderConjHome(){
 let available=[...new Set(Object.values(CONJUGATIONS).flatMap(v=>Object.keys(v.forms).filter(k=>k!=="participio")))];
 $("#conjContent").innerHTML=`<div class="panel"><h2>Allenamento dei verbi</h2><p class="muted">Seleziona uno o più tempi. Verranno chieste esclusivamente forme appartenenti ai tempi selezionati.</p><div class="tensefiltergrid"><label><input type="checkbox" id="allTenses" ${state.tenseFilters.length?"":"checked"}> Tutti i tempi</label>${available.map(k=>`<label><input type="checkbox" class="tenseChoice" value="${k}" ${state.tenseFilters.includes(k)?"checked":""}> ${esc(TENSES[k]||k)}</label>`).join("")}</div><p class="muted">Scegli un verbo. Prima della tabella dovrai rispondere a due domande casuali.</p><div class="verbpicker">${Object.keys(CONJUGATIONS).map(v=>`<button class="secondary" data-verb="${v}" ${tenseOptions(CONJUGATIONS[v]).length?"":"disabled"}>${v}</button>`).join(" ")}</div></div>`;
 $("#allTenses").onchange=()=>{state.tenseFilters=[];renderConjHome()};
 document.querySelectorAll(".tenseChoice").forEach(c=>c.onchange=()=>{state.tenseFilters=[...document.querySelectorAll(".tenseChoice:checked")].map(x=>x.value);renderConjHome()});
 document.querySelectorAll("[data-verb]").forEach(b=>b.onclick=()=>startQuiz(b.dataset.verb));
}
const SENTENCE_TENSE_LABELS={presente:"Presente",perfecto:"Pretérito perfecto",indefinido:"Pretérito indefinido",imperfecto:"Pretérito imperfecto",pluscuamperfecto:"Pluscuamperfecto",futuroProximo:"Futuro próximo",futuro:"Futuro simple",condicional:"Condicional simple",subjuntivo:"Presente de subjuntivo",subjuntivoPerfecto:"Pretérito perfecto de subjuntivo",subjuntivoImperfecto:"Imperfecto de subjuntivo",subjuntivoPluscuamperfecto:"Pluscuamperfecto de subjuntivo",condicionalCompuesto:"Condicional compuesto"};
function grammarTags(sentence){
 const tags=new Set([grammarTag(sentence)]),s=sentence.toLowerCase();
 if(/\b(habría|habrías|habríamos|habrían)\b/.test(s))tags.add("condicionalCompuesto");
 if(/\b(sería|serías|seríamos|serían|tendría|tendrías|tendríamos|tendrían|podría|podrías|podríamos|podrían|viajaría|viajarías|aprendería|aprenderías|gustaría|gustarían|vendría|vendríamos|haría|harías)\b/.test(s))tags.add("condicional");
 if(/\b(hubiera|hubieras|hubiéramos|hubieran|hubiese|hubieses|hubiésemos|hubiesen)\s+(?:dicho|hecho|visto|puesto|sido|ido|venido|abierto|escrito|roto|estado|tenido|podido|comido|hablado)\b/.test(s)||/\b(hubiera|hubieras|hubiéramos|hubieran|hubiese|hubieses|hubiésemos|hubiesen)\s+\w+(?:ado|ido)\b/.test(s))tags.add("subjuntivoPluscuamperfecto");
 if(/\b(tuviera|tuvieras|tuvieramos|tuvieran|pudiera|pudieras|pudiéramos|pudieran|fuera|fueras|fuéramos|fueran|estuviera|estuvieras)\b/.test(s))tags.add("subjuntivoImperfecto");
 return [...tags].filter(k=>SENTENCE_TENSE_LABELS[k]);
}
function sentencePool(){return SENTENCES.map((s,i)=>({s,i,tags:grammarTags(s[0])})).filter(x=>!state.sentenceTenseFilters.length||x.tags.some(t=>state.sentenceTenseFilters.includes(t)));}
function renderSentence(){
 let all=SENTENCES.map((s,i)=>({s,i,tags:grammarTags(s[0])}));
 let available=[...new Set(all.flatMap(x=>x.tags))].filter(k=>SENTENCE_TENSE_LABELS[k]);
 let pool=sentencePool();
 if(!pool.length){sentenceIndex=0;}
 let item=pool.length?pool[sentenceIndex%pool.length]:null;
 let s=item?.s||null,source=s?(state.direction==="it-es"?s[1]:s[0]):"Nessuna frase disponibile per i tempi selezionati.",target=s?(state.direction==="it-es"?s[0]:s[1]):"";
 const scrollY=window.scrollY;
 $("#sentenceContent").innerHTML=`<div class="panel"><div class="muted">FRASI · ${pool.length?sentenceIndex%pool.length+1:0} / ${pool.length}</div><div class="sentencefilters"><div class="tensefiltergrid sentence-tense-grid"><b>Tempi da allenare</b><label><input type="checkbox" id="allSentenceTenses" ${state.sentenceTenseFilters.length?"":"checked"}> Tutti i tempi</label>${available.map(k=>`<label><input type="checkbox" class="sentenceTenseChoice" value="${k}" ${state.sentenceTenseFilters.includes(k)?"checked":""}> ${esc(SENTENCE_TENSE_LABELS[k])}</label>`).join("")}</div><button class="directiontoggle" id="switchSentence">Inverti direzione</button></div><h2>Traduci ${state.direction==="it-es"?"in spagnolo":"in italiano"}</h2><div class="sentence">${esc(source)}</div><textarea class="sentenceanswer" id="sentenceAnswer" placeholder="Scrivi la traduzione…" ${item?"":"disabled"}></textarea><div class="rowbuttons"><button class="primary" id="checkSentence" ${item?"":"disabled"}>Verifica</button><button class="secondary" id="nextSentence" ${item?"":"disabled"}>Frase successiva →</button><button class="secondary" id="randomSentence" ${item?"":"disabled"}>Casuale</button></div><div id="sentenceResult"></div></div>`;
 $("#allSentenceTenses").onchange=()=>{state.sentenceTenseFilters=[];sentenceIndex=0;renderSentence()};
 document.querySelectorAll(".sentenceTenseChoice").forEach(c=>c.onchange=()=>{state.sentenceTenseFilters=[...document.querySelectorAll(".sentenceTenseChoice:checked")].map(x=>x.value);sentenceIndex=0;renderSentence()});
 $("#switchSentence").onclick=()=>{state.direction=state.direction==="it-es"?"es-it":"it-es";renderSentence()};
 if(item){
  $("#checkSentence").onclick=()=>{let entered=$("#sentenceAnswer").value,ok=matches(entered,[target]);$("#sentenceResult").innerHTML=`<div class="sentence-answer-result ${ok?"is-correct":"is-wrong"}"><span class="entered-sentence">${esc(entered||"—")}</span><strong>${esc(target)}</strong></div>`;$("#sentenceContent .panel").classList.toggle("is-correct",ok);$("#sentenceContent .panel").classList.toggle("is-wrong",!ok);if(!ok){profileData().sentenceWrong.push(item.i);save()}};
  $("#nextSentence").onclick=()=>{sentenceIndex++;renderSentence()};$("#randomSentence").onclick=()=>{sentenceIndex=Math.floor(Math.random()*pool.length);renderSentence()};
 }
 window.scrollTo({top:scrollY,behavior:"instant"});
}
function renderGrammar(){$("#grammarContent").innerHTML=`<div class="panel"><h2>Grammatica spagnola</h2><p class="muted">Tabelle dei verbi modello e dei principali verbi irregolari. Tocca una forma per ascoltarla.</p>${Object.keys(CONJUGATIONS).map(v=>`<details class="tensebox"><summary>${v}</summary>${verbTable(v)}</details>`).join("")}</div><div class="grammarbox"><h3>Contrazioni spagnole: al e del</h3><p><b>a + el = al</b> · Voy al cine.</p><p><b>de + el = del</b> · Vengo del trabajo.</p><p>Le altre combinazioni restano separate: a la, de la, en el, por el, con el. Eccezione: de El Salvador.</p><h3>Esercizio</h3><div id="prepExercise"></div></div><div class="grammarbox"><h3>Verbi e preposizioni</h3><p>Le preposizioni fanno parte della costruzione verbale e vanno imparate insieme al verbo.</p>${VERB_PREPS.map(x=>`<p><b>${esc(x[0])}</b> → ${esc(x[1])}</p>`).join("")}</div><div class="grammarbox"><h3>Uso del congiuntivo</h3><p>Si usa spesso per desideri, emozioni, dubbi, necessità e finalità: Quiero que vengas; No creo que sea verdad; Es importante que estudies.</p><h3>Tempi composti</h3><p>Se formano con haber coniugato + participio: he hablado, había comido, haya vivido. Il participio regolare termina in -ado per -ar e -ido per -er/-ir.</p></div>`;renderPrep();bindSounds()}
function renderPrep(){let p=PREPS[prepIndex%PREPS.length];$("#prepExercise").innerHTML=`<p>Completa: <b>${esc(p[2])}</b></p><input id="prepAnswer" class="quizinput" placeholder="Scrivi la forma…"><div class="rowbuttons"><button class="primary" id="checkPrep">Verifica</button><button class="secondary" id="nextPrep">Prossima</button></div><div id="prepResult" class="quizresult"></div>`;$("#checkPrep").onclick=()=>{$("#prepResult").textContent=clean($("#prepAnswer").value)===clean(p[1])?"Corretto.":`Soluzione: ${p[1]}`};$("#nextPrep").onclick=()=>{prepIndex++;renderPrep()}}
function renderPrepsPage(){let p=VERB_PREPS[verbPrepIndex%VERB_PREPS.length],p2=PREPS[(verbPrepIndex*3)%PREPS.length];$("#prepsContent").innerHTML=`<div class="panel"><div class="muted">VERBI + PREPOSIZIONI · ${verbPrepIndex+1} / ${VERB_PREPS.length}</div><h2>Completa la costruzione</h2><p class="sentence">${esc(p[2])}</p><p class="muted">Traduci in spagnolo includendo la preposizione corretta.</p><input id="verbPrepAnswer" class="quizinput" placeholder="Traduzione italiana…"><div class="rowbuttons"><button class="primary" id="checkVerbPrep">Verifica</button><button class="secondary" id="showVerbPrep">Mostra la soluzione</button><button class="secondary" id="nextVerbPrep">Prossima →</button></div><div id="verbPrepResult" class="quizresult"></div></div><div class="grammarbox"><h3>Contrazioni e combinazioni</h3><p><b>${esc(p2[0])}</b> → ${esc(p2[1])}</p><p>${esc(p2[2])}</p><button class="secondary" id="nextArticlePrep">Altra combinazione</button><div id="articlePrepResult"></div></div><div class="grammarbox"><h3>Riepilogo delle costruzioni verbali</h3>${VERB_PREPS.map(x=>`<p><b>${esc(x[0])}</b> → ${esc(x[1])}</p>`).join("")}</div>`;$("#checkVerbPrep").onclick=()=>{let ok=matches($("#verbPrepAnswer").value,[p[3]]);$("#verbPrepResult").innerHTML=`${ok?"✓ Corretto.":"Correzione:"} <b>${esc(p[3])}</b>`;if(!ok){profileData().prepWrong.push(verbPrepIndex);save()}};$("#showVerbPrep").onclick=()=>$("#verbPrepResult").textContent=p[3];$("#nextVerbPrep").onclick=()=>{verbPrepIndex=(verbPrepIndex+1)%VERB_PREPS.length;renderPrepsPage()};$("#nextArticlePrep").onclick=()=>{$("#articlePrepResult").textContent=`Soluzione: ${p2[3]}`}}
function bindSounds(){document.querySelectorAll("[data-say]").forEach(b=>b.onclick=()=>speak(b.dataset.say))}
$("#profile").onchange=e=>{state.profile=e.target.value;currentId=null;render()};$("#addProfile").onclick=()=>{let n=prompt("Nome del nuovo profilo:");if(n&&n.trim()){state.profile=n.trim();profileData();save();render()}};
$("#group").onchange=e=>{state.group=e.target.value;currentId=null;state.index=0;render()};$("#theme").onchange=e=>{state.theme=e.target.value;currentId=null;state.index=0;renderLearn()};$("#mode").onchange=e=>{state.mode=e.target.value;currentId=null;state.index=0;renderLearn()};$("#conjFilter")?.addEventListener("change",e=>{state.conjFilter=e.target.value;currentId=null;state.index=0;renderLearn()});$("#search").oninput=e=>{state.query=e.target.value;currentId=null;state.index=0;renderLearn()};
$("#navLearn").onclick=()=>setPage("learn");$("#navSentences").onclick=()=>setPage("sentences");$("#navConj").onclick=()=>setPage("conj");$("#navGrammar").onclick=()=>setPage("grammar");$("#navPreps").onclick=()=>setPage("preps");$("#navSaved").onclick=()=>setPage("saved");$("#topNext").onclick=()=>{if(state.page==="learn"){nextWord()}else if(state.page==="sentences"){sentenceIndex++;renderSentence()}else if(state.page==="preps"){verbPrepIndex++;renderPrepsPage()}else if(state.page==="conj"){renderConjHome()}};
document.addEventListener("click",e=>{let b=e.target.closest("[data-say]");if(b)speak(b.dataset.say)});
render();
