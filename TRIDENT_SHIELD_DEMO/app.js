import { bus } from "../shared/event-bus.js?v=5";
import { SCENARIOS, scenarioList } from "../shared/model.js?v=5";

const state={scenarioId:"gnss",phase:0,decision:null,risk:8,readiness:96};
const $=(selector)=>document.querySelector(selector);
const scenario=()=>SCENARIOS[state.scenarioId];

function publishScenario(){bus.publish("TRIDENT","scenario.selected",{scenarioId:state.scenarioId,scenario:{code:scenario().code,name:scenario().name,athena:scenario().athena,axes:scenario().axes,summary:scenario().summary}});}

function render(){
  $("#scenarioSelect").value=state.scenarioId;$("#scenarioSummary").textContent=scenario().summary;
  const current=state.phase?scenario().phases[state.phase-1]:null;
  $("#phaseTitle").textContent=current?.name||"Baseline";$("#phaseDetail").textContent=current?.detail||"Seleziona e avvia una simulazione controllata.";$("#phaseCount").textContent=`${state.phase} / ${scenario().phases.length}`;
  $("#phaseList").innerHTML=scenario().phases.map((phase,index)=>`<li class="${state.phase===index+1?"active":state.phase>index+1?"complete":""}">${phase.name}</li>`).join("");
  $("#advanceButton").textContent=state.phase?state.phase===scenario().phases.length?"Scenario completato":`Avanza alla fase ${state.phase+1}`:"Avvia fase 1";$("#advanceButton").disabled=state.phase===scenario().phases.length;
  const available=state.phase>=scenario().decisionAt;$("#decisionQuestion").textContent=available?scenario().decision.question:"La decisione sarà disponibile alla fase 2";
  $("#decisionOptions").innerHTML=available?scenario().decision.options.map((option)=>`<button class="decision-option" data-decision="${option.id}"><b>${option.id}</b><span>${option.label}</span></button>`).join(""):"";
  document.querySelectorAll("[data-decision]").forEach((button)=>button.addEventListener("click",()=>chooseDecision(button.dataset.decision)));
  if(state.decision){$("#decisionOutcome").className=`decision-outcome tone-${state.decision.quality}`;$("#decisionOutcome").innerHTML=`<strong>${state.decision.verdict}</strong><p>${state.decision.explanation}</p>`;}else{$("#decisionOutcome").className="decision-outcome hidden";}
  $("#riskValue").textContent=String(state.risk).padStart(2,"0");$("#readinessValue").textContent=`${state.readiness}%`;
}

function setScenario(id,emit=true){state.scenarioId=id;state.phase=0;state.decision=null;state.risk=8;state.readiness=96;if(emit)publishScenario();render();}

function advance(){if(state.phase>=scenario().phases.length)return;state.phase+=1;state.decision=null;const phase=scenario().phases[state.phase-1];state.risk=phase.risk;state.readiness=phase.readiness;bus.publish("TRIDENT","attack.phase",{scenarioId:state.scenarioId,phase:state.phase,phaseData:phase});render();}

function chooseDecision(id){const decision=scenario().decision.options.find((option)=>option.id===id);state.decision=decision;state.risk=Math.max(0,Math.min(100,state.risk+decision.riskDelta));state.readiness=Math.max(0,Math.min(100,state.readiness+decision.readinessDelta));bus.publish("TRIDENT","decision.made",{scenarioId:state.scenarioId,phase:state.phase,decision});render();}

function process(event){
  if(event.type==="system.reset"){setScenario("gnss",false);$("#lastEvent").textContent="Federazione ripristinata";queueMicrotask(publishScenario);return;}
  if(event.type==="twin.updated"){state.risk=event.payload.risk;state.readiness=event.payload.readiness;$("#lastEvent").textContent=event.payload.reason;render();}
}

$("#scenarioSelect").innerHTML=scenarioList.map((item)=>`<option value="${item.id}">${item.code} · ${item.name}</option>`).join("");
$("#scenarioSelect").addEventListener("change",(event)=>setScenario(event.target.value));$("#advanceButton").addEventListener("click",advance);$("#resetButton").addEventListener("click",()=>bus.reset("TRIDENT"));
bus.subscribe(process);
const history=bus.history();const selectedIndex=history.findLastIndex((event)=>event.type==="scenario.selected");const selected=selectedIndex>=0?history[selectedIndex]:null;if(selected)state.scenarioId=selected.payload.scenarioId;else queueMicrotask(publishScenario);
history.slice(Math.max(0,selectedIndex)).forEach((event)=>{if(event.type==="attack.phase"&&event.payload.scenarioId===state.scenarioId){state.phase=event.payload.phase;state.risk=event.payload.phaseData.risk;state.readiness=event.payload.phaseData.readiness;}if(event.type==="decision.made"&&event.payload.scenarioId===state.scenarioId)state.decision=event.payload.decision;if(event.type==="twin.updated"){state.risk=event.payload.risk;state.readiness=event.payload.readiness;}});render();
