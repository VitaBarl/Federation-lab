import { bus } from "../shared/event-bus.js?v=5";
import { SCENARIOS, ASSETS, clamp, fitLabel, qualityLabel } from "../shared/model.js?v=5";

const state={scenarioId:null,decision:null,risk:8,readiness:96,assets:{},selected:null,applied:[]};
const $=(selector)=>document.querySelector(selector);
const scenario=()=>state.scenarioId?SCENARIOS[state.scenarioId]:null;

function render(){
  const item=scenario();$("#scenarioTitle").textContent=item?item.name:"In attesa di TRIDENT";$("#scenarioCode").textContent=item?.athena||"—";$("#contextText").textContent=item?.summary||"Lo scenario e le decisioni verranno ricevuti sul bus federato.";$("#axisList").innerHTML=item?item.axes.map((axis)=>`<span>${axis}</span>`).join(""):"";
  if(state.decision){$("#decisionEmpty").classList.add("hidden");$("#assessmentContent").className=`assessment-content tone-${state.decision.quality}`;$("#decisionVerdict").textContent=`${qualityLabel(state.decision.quality)} · ${state.decision.verdict}`;$("#decisionExplanation").textContent=state.decision.explanation;$("#causalChain").innerHTML=`<span>DECISIONE ${qualityLabel(state.decision.quality)}</span><i>→</i><span>RISCHIO ${state.decision.riskDelta>=0?"+":""}${state.decision.riskDelta}</span><i>→</i><span>READINESS ${state.decision.readinessDelta>=0?"+":""}${state.decision.readinessDelta}</span>`;}else{$("#decisionEmpty").classList.remove("hidden");$("#assessmentContent").classList.add("hidden");}
  $("#countermeasureList").innerHTML=item?item.countermeasures.map((cm,index)=>`<article class="cm-card ${index===0?"recommended":""}"><div class="cm-head"><span>#${index+1} ${cm.id}</span><b class="cm-fit tone-${cm.fit==="recommended"?"correct":cm.fit}">${fitLabel(cm.fit)}</b></div><h3>${cm.name}</h3><p>${cm.rationale}</p><button data-cm="${cm.id}" ${state.applied.includes(cm.id)?"disabled":""}>${state.applied.includes(cm.id)?"✓ Applicata":"Valuta impatto"}</button></article>`).join(""):"";
  document.querySelectorAll("[data-cm]").forEach((button)=>button.addEventListener("click",()=>preview(button.dataset.cm)));
}

function preview(id){const cm=scenario().countermeasures.find((item)=>item.id===id);state.selected=cm;$("#impactPanel").classList.remove("hidden");$("#impactTitle").textContent=`${cm.id} · ${cm.name}`;$("#fitBadge").textContent=fitLabel(cm.fit);$("#fitBadge").className=`status-chip tone-${cm.fit==="recommended"?"correct":cm.fit}`;const projectedRisk=clamp(state.risk-cm.reduction,4,100);const projectedReadiness=clamp(state.readiness+cm.readinessDelta,0,100);$("#impactMetrics").innerHTML=`<div class="metric"><span>RISCHIO</span><strong>${state.risk} <b>→ ${projectedRisk}</b></strong></div><div class="metric"><span>READINESS</span><strong>${state.readiness}% <b>→ ${projectedReadiness}%</b></strong></div>`;$("#assetDeltas").innerHTML=Object.entries(cm.effects).map(([id,after])=>`<div class="asset-delta"><strong>${ASSETS[id].name}</strong><div><span>${state.assets[id]?.[1]||ASSETS[id].normal}</span><i>→</i><span>${after[1]}</span></div></div>`).join("");$("#impactRationale").textContent=cm.rationale;$("#previewSync").textContent="Anteprima sincronizzata con NEREIDE · lo stato reale non è ancora modificato.";$("#applyButton").textContent=cm.fit==="wrong"?"Applica comunque":"Autorizza e applica";bus.publish("ATHENA","countermeasure.evaluated",{scenarioId:state.scenarioId,countermeasure:cm,evaluationId:`${Date.now()}-${cm.id}`});}

function cancelPreview(){if(!state.selected)return;bus.publish("ATHENA","countermeasure.preview.cancelled",{scenarioId:state.scenarioId,countermeasureId:state.selected.id});state.selected=null;$("#impactPanel").classList.add("hidden");}

function apply(){const cm=state.selected;if(!cm)return;state.applied.push(cm.id);bus.publish("ATHENA","countermeasure.applied",{scenarioId:state.scenarioId,countermeasure:cm});$("#impactPanel").classList.add("hidden");state.selected=null;render();}

function process(event,replay=false){
  if(event.type==="system.reset"){Object.assign(state,{scenarioId:null,decision:null,risk:8,readiness:96,assets:{},selected:null,applied:[]});$("#impactPanel").classList.add("hidden");render();return;}
  if(event.type==="scenario.selected"){state.scenarioId=event.payload.scenarioId;state.decision=null;state.risk=8;state.readiness=96;state.assets={};state.selected=null;state.applied=[];$("#impactPanel").classList.add("hidden");render();}
  if(event.type==="decision.made"&&event.payload.scenarioId===state.scenarioId){state.decision=event.payload.decision;state.selected=null;$("#impactPanel").classList.add("hidden");render();}
  if(event.type==="twin.updated"){state.risk=event.payload.risk;state.readiness=event.payload.readiness;state.assets=event.payload.assets||{};render();}
  if(event.type==="countermeasure.applied"&&event.payload.scenarioId===state.scenarioId&&!state.applied.includes(event.payload.countermeasure.id)){state.applied.push(event.payload.countermeasure.id);render();}
}

$("#applyButton").addEventListener("click",apply);$("#cancelPreviewButton").addEventListener("click",cancelPreview);bus.history().forEach((event)=>process(event,true));bus.subscribe(process);render();
