import { bus, eventTime } from "./shared/event-bus.js?v=5";
import { SCENARIOS, qualityLabel } from "./shared/model.js?v=5";

const state={scenarioId:null,risk:8,readiness:96,decision:null,events:[],preview:false};
const $=(selector)=>document.querySelector(selector);
const colors={TRIDENT:"var(--amber)",ATHENA:"var(--purple)",NEREIDE:"var(--cyan)",HUB:"var(--blue)"};

function eventLabel(event){
  if(event.type==="scenario.selected")return `Scenario: ${event.payload.scenario.name}`;
  if(event.type==="attack.phase")return `Fase ${event.payload.phase}: ${event.payload.phaseData.name}`;
  if(event.type==="decision.made")return `${event.payload.decision.verdict}: ${event.payload.decision.label}`;
  if(event.type==="countermeasure.evaluated")return `Valutazione ${event.payload.countermeasure.id}: ${event.payload.countermeasure.name}`;
  if(event.type==="countermeasure.applied")return `${event.payload.countermeasure.id}: ${event.payload.countermeasure.name}`;
  if(event.type==="countermeasure.preview.cancelled")return `Anteprima ${event.payload.countermeasureId} annullata`;
  if(event.type==="twin.previewed")return event.payload.reason;
  if(event.type==="twin.updated")return event.payload.reason;
  if(event.type==="system.reset")return "Federazione ripristinata";
  return event.type;
}

function render(){
  $("#scenarioValue").textContent=state.scenarioId?SCENARIOS[state.scenarioId].name:"IN ATTESA";$("#riskValue").textContent=String(state.risk).padStart(2,"0");$("#riskValue").style.color=state.risk>=70?"var(--red)":"";$("#readinessValue").textContent=`${state.readiness}%`;$("#readinessValue").style.color=state.readiness<55?"var(--red)":"";$("#riskLabel").textContent=state.preview?"RISCHIO PREVISTO":"RISCHIO TWIN";$("#readinessLabel").textContent=state.preview?"READINESS PREVISTA":"MISSION READINESS";$("#riskMetric").classList.toggle("preview",state.preview);$("#readinessMetric").classList.toggle("preview",state.preview);$("#decisionValue").textContent=state.decision?qualityLabel(state.decision.quality):"—";$("#decisionValue").style.color=state.decision?.quality==="wrong"?"var(--red)":state.decision?.quality==="correct"?"var(--cyan)":"";$("#eventCount").textContent=`${state.events.length} EVENTI`;
  const latest=state.events[0];if(latest)$("#lastEvent").textContent=`${latest.source} · ${eventLabel(latest)}`;
  $("#eventLog").innerHTML=state.events.slice(0,12).map((event)=>`<li style="--event-color:${colors[event.source]||"var(--blue)"}"><span>${event.source}</span><strong>${eventLabel(event)}</strong><time>${eventTime(event)}</time></li>`).join("");
  if(state.decision?.quality==="wrong"){$("#wrongDecision").classList.remove("hidden");$("#wrongTitle").textContent=state.decision.verdict;$("#wrongChain").innerHTML=`<span>DECISIONE ERRATA</span><i>→</i><span>RISCHIO +${state.decision.riskDelta}</span><i>→</i><span>READINESS ${state.decision.readinessDelta}</span><i>→</i><span>PROPAGAZIONE NEL TWIN</span>`;$("#wrongExplanation").textContent=state.decision.explanation;}else{$("#wrongDecision").classList.add("hidden");}
}

function process(event,replay=false){
  if(event.type==="system.reset"){Object.assign(state,{scenarioId:null,risk:8,readiness:96,decision:null,events:[],preview:false});}
  if(event.type==="scenario.selected"){state.scenarioId=event.payload.scenarioId;state.decision=null;state.preview=false;}
  if(event.type==="decision.made")state.decision=event.payload.decision;
  if(event.type==="twin.previewed"){state.risk=event.payload.risk;state.readiness=event.payload.readiness;state.preview=true;}
  if(event.type==="twin.updated"){state.risk=event.payload.risk;state.readiness=event.payload.readiness;state.preview=false;}
  state.events.unshift(event);state.events=state.events.slice(0,80);
  document.querySelector(`[data-node="${event.source}"]`)?.classList.add("pulse");setTimeout(()=>document.querySelector(`[data-node="${event.source}"]`)?.classList.remove("pulse"),750);
  render();
}

bus.history().forEach((event)=>process(event,true));bus.subscribe(process);$("#resetButton").addEventListener("click",()=>bus.reset("HUB"));render();
