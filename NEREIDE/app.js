import { bus, eventTime } from "../shared/event-bus.js?v=5";
import { SCENARIOS, ASSETS, defaultAssets, clamp } from "../shared/model.js?v=5";

const state={scenarioId:null,phase:0,risk:8,readiness:96,assets:defaultAssets(),causes:[],defended:false,preview:null};
const $=(selector)=>document.querySelector(selector);

function addCause(event,title,detail){state.causes.unshift({source:event.source,title,detail,time:eventTime(event)});state.causes=state.causes.slice(0,7);}
function cloneAssets(assets=state.assets){return Object.fromEntries(Object.entries(assets).map(([id,value])=>[id,[...value]]));}
function applyChanges(changes={},target=state.assets){Object.entries(changes).forEach(([id,value])=>{target[id]=[...value];});return target;}

function render(){
  const view=state.preview||state;$("#riskValue").textContent=String(view.risk).padStart(2,"0");$("#riskValue").className=view.risk>=70?"bad":"";$("#readinessValue").textContent=`${view.readiness}%`;$("#readinessValue").className=view.readiness<55?"bad":"good";$("#criticalValue").textContent=String(Object.values(view.assets).filter(([status])=>status==="critical").length);$("#scenarioValue").textContent=state.scenarioId?SCENARIOS[state.scenarioId].code:"BASE";
  $("#previewBanner").classList.toggle("hidden",!state.preview);$("#twin").classList.toggle("previewing",Boolean(state.preview));if(state.preview){$("#previewTitle").textContent=`${state.preview.countermeasure.id} · ${state.preview.countermeasure.name}`;$("#previewDetail").textContent=`Rischio previsto ${state.risk} → ${state.preview.risk} · readiness ${state.readiness}% → ${state.preview.readiness}%.`;}
  document.querySelectorAll(".asset").forEach((node)=>{const current=view.assets[node.dataset.asset]||["nominal",ASSETS[node.dataset.asset].normal];node.classList.remove("degraded","critical","contained");if(current[0]!=="nominal")node.classList.add(current[0]);node.querySelector("em").textContent=current[1];});
  document.querySelectorAll(".twin path").forEach((path)=>{path.classList.remove("active","defended");if(state.phase||state.preview)path.classList.add(view.defended?"defended":"active");});
  const previewCause=state.preview?`<li class="preview-cause"><span class="cause-source">ATHENA</span><div><b>Anteprima · ${state.preview.countermeasure.id}</b><p>${state.preview.countermeasure.rationale} Stato simulato, non ancora applicato.</p></div></li>`:"";const history=state.causes.length?state.causes.map((cause)=>`<li><span class="cause-source">${cause.source}</span><div><b>${cause.title}</b><p>${cause.detail}</p></div></li>`).join(""):`<li><span class="cause-source">NEREIDE</span><div><b>Baseline sincronizzata</b><p>Nessun effetto cyber-fisico attivo.</p></div></li>`;$("#causalLog").innerHTML=previewCause+history;
}

function publishUpdate(reason){bus.publish("NEREIDE","twin.updated",{scenarioId:state.scenarioId,phase:state.phase,risk:state.risk,readiness:state.readiness,assets:state.assets,reason});}
function publishPreview(){const view=state.preview;bus.publish("NEREIDE","twin.previewed",{scenarioId:state.scenarioId,phase:state.phase,risk:view.risk,readiness:view.readiness,assets:view.assets,countermeasureId:view.countermeasure.id,reason:`Anteprima ${view.countermeasure.id} sul digital twin`});}

function reset(){Object.assign(state,{scenarioId:null,phase:0,risk:8,readiness:96,assets:defaultAssets(),causes:[],defended:false,preview:null});render();}

function process(event,replay=false){
  let changed=false,reason="";
  if(event.type==="system.reset"){reset();if(!replay)publishUpdate("Baseline federata ripristinata");return;}
  if(event.type==="scenario.selected"){state.scenarioId=event.payload.scenarioId;state.phase=0;state.risk=8;state.readiness=96;state.assets=defaultAssets();state.causes=[];state.defended=false;state.preview=null;addCause(event,"Scenario ricevuto",event.payload.scenario.name);changed=true;reason=`Scenario ${event.payload.scenario.name} caricato`;}
  if(event.type==="attack.phase"&&event.payload.scenarioId===state.scenarioId){const phase=event.payload.phaseData;state.phase=event.payload.phase;state.risk=phase.risk;state.readiness=phase.readiness;state.assets=defaultAssets();applyChanges(phase.states);state.defended=false;state.preview=null;addCause(event,phase.name,phase.detail);changed=true;reason=`Fase ${event.payload.phase}: ${phase.name}`;}
  if(event.type==="decision.made"&&event.payload.scenarioId===state.scenarioId){const decision=event.payload.decision;state.risk=clamp(state.risk+decision.riskDelta,0,100);state.readiness=clamp(state.readiness+decision.readinessDelta,0,100);applyChanges(decision.assetChanges);state.preview=null;addCause(event,decision.verdict,`${decision.explanation} Rischio ${decision.riskDelta>=0?"+":""}${decision.riskDelta}, readiness ${decision.readinessDelta>=0?"+":""}${decision.readinessDelta}.`);changed=true;reason=decision.verdict;}
  if(event.type==="countermeasure.evaluated"&&event.payload.scenarioId===state.scenarioId){const cm=event.payload.countermeasure;const assets=applyChanges(cm.effects,cloneAssets());state.preview={risk:clamp(state.risk-cm.reduction,4,100),readiness:clamp(state.readiness+cm.readinessDelta,0,100),assets,defended:cm.fit!=="wrong",countermeasure:cm};render();if(!replay)publishPreview();return;}
  if(event.type==="countermeasure.preview.cancelled"&&event.payload.scenarioId===state.scenarioId){state.preview=null;render();if(!replay)publishUpdate("Anteprima annullata · stato reale ripristinato");return;}
  if(event.type==="countermeasure.applied"&&event.payload.scenarioId===state.scenarioId){const cm=event.payload.countermeasure;state.preview=null;state.risk=clamp(state.risk-cm.reduction,4,100);state.readiness=clamp(state.readiness+cm.readinessDelta,0,100);applyChanges(cm.effects);state.defended=cm.fit!=="wrong";addCause(event,`${cm.id} · ${cm.name}`,`${cm.rationale} Rischio −${cm.reduction}, readiness ${cm.readinessDelta>=0?"+":""}${cm.readinessDelta}.`);changed=true;reason=`${cm.id} ${cm.fit==="wrong"?"non efficace":"applicata"}`;}
  if(changed){render();if(!replay)publishUpdate(reason);}
}

bus.history().forEach((event)=>process(event,true));bus.subscribe(process);render();
