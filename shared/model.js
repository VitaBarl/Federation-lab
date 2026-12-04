export const ASSETS = {
  shore:{name:"Operations Center",zone:"SHORE",normal:"Nominale"},
  satcom:{name:"SATCOM Gateway",zone:"SPACE LINK",normal:"Nominale"},
  bridge:{name:"Bridge · GNSS/INS",zone:"NAVIGATION",normal:"Nominale"},
  dmz:{name:"DMZ · IDS",zone:"DEFENCE",normal:"Monitoraggio"},
  it:{name:"Servizi IT di bordo",zone:"SHIP IT",normal:"Nominale"},
  ot:{name:"Industrial Firewall",zone:"OT ZONE",normal:"Protetto"},
  plc:{name:"PLC motore",zone:"PROPULSION",normal:"78 RPM"}
};

export const SCENARIOS = {
  gnss:{
    code:"GNSS",name:"Spoofing GNSS",athena:"SCN-001",summary:"Falsa posizione con divergenza GNSS/INS e possibile propagazione verso la conduzione nave.",axes:["DETECT · RESPOND","SEA · SPACE · CYBER","TOOL · INTELLIGENCE","PHYSICAL · VIRTUAL"],decisionAt:2,
    phases:[
      {name:"Segnale anomalo",detail:"Variazione coerente ma non confermata sul ricevitore GNSS.",risk:29,readiness:88,states:{satcom:["degraded","Segnale sospetto"]}},
      {name:"Divergenza GNSS/INS",detail:"La soluzione satellitare diverge di 186 m dalla navigazione inerziale.",risk:45,readiness:77,states:{satcom:["degraded","Spoofing probabile"],bridge:["degraded","Δ posizione 186 m"]}},
      {name:"Rotta degradata",detail:"Il course over ground devia di 6,4° dalla rotta pianificata.",risk:62,readiness:63,states:{satcom:["degraded","Spoofing rilevato"],bridge:["critical","Rotta non affidabile"]}},
      {name:"Propagazione operativa",detail:"L’incertezza raggiunge pianificazione e controllo della propulsione.",risk:76,readiness:49,states:{satcom:["degraded","Spoofing rilevato"],bridge:["critical","Navigazione degradata"],ot:["degraded","Input non validato"]}}
    ],
    decision:{question:"Quale decisione assume il comando dopo la divergenza GNSS/INS?",options:[
      {id:"A",label:"Continuare affidandosi al solo GNSS",quality:"wrong",verdict:"Decisione errata",explanation:"Conferma il dato compromesso e propaga l’errore alla condotta nave.",riskDelta:18,readinessDelta:-16,assetChanges:{bridge:["critical","Rotta falsa accettata"],ot:["degraded","Input GNSS propagato"]}},
      {id:"B",label:"Ridurre velocità senza validare la posizione",quality:"partial",verdict:"Decisione parziale",explanation:"Limita l’impatto fisico, ma non rimuove la fonte non affidabile.",riskDelta:3,readinessDelta:-7,assetChanges:{bridge:["degraded","Velocità ridotta"]}},
      {id:"C",label:"Cross-check INS/radar e scarto del segnale",quality:"correct",verdict:"Decisione corretta",explanation:"Crea una fonte indipendente e impedisce la propagazione dell’errore.",riskDelta:-10,readinessDelta:7,assetChanges:{bridge:["contained","Navigazione alternativa"]}}
    ]},
    countermeasures:[
      {id:"CM-004",name:"Fallback navigazione e risposta GNSS",fit:"recommended",reduction:30,readinessDelta:18,rationale:"Agisce direttamente sulla fonte e ripristina una soluzione di navigazione affidabile.",effects:{satcom:["contained","Segnale escluso"],bridge:["contained","Fallback INS/radar"]}},
      {id:"CM-002",name:"Correlazione CTI multi-sorgente",fit:"partial",reduction:11,readinessDelta:4,rationale:"Migliora la confidenza, ma non sostituisce il fallback di navigazione.",effects:{dmz:["contained","Correlazione attiva"]}},
      {id:"CM-003",name:"Isolamento rete IT di bordo",fit:"wrong",reduction:3,readinessDelta:-9,rationale:"Interrompe servizi non coinvolti e non neutralizza la sorgente GNSS.",effects:{it:["contained","IT isolata"]}}
    ]
  },
  satcom:{
    code:"SAT",name:"DoS SATCOM",athena:"SCN-007",summary:"Saturazione del gateway nave-terra e perdita progressiva della sincronizzazione shore.",axes:["DETECT · RESPOND","SPACE · SEA · CYBER","INTELLIGENCE · TOOL","VIRTUAL · COGNITIVE"],decisionAt:2,
    phases:[
      {name:"Picco di traffico",detail:"Richieste sintetiche oltre la baseline raggiungono il gateway.",risk:25,readiness:91,states:{shore:["degraded","Traffico elevato"]}},
      {name:"Latenza SATCOM",detail:"La latenza simulata supera 700 ms e cresce rapidamente.",risk:43,readiness:79,states:{shore:["degraded","Coda crescente"],satcom:["degraded","Latenza 742 ms"]}},
      {name:"Telemetria stale",detail:"I campioni shore non sono più sincronizzati con la nave.",risk:61,readiness:65,states:{shore:["critical","Telemetria stale"],satcom:["critical","Link saturo"],dmz:["degraded","IDS 31 eventi"]}},
      {name:"Link indisponibile",detail:"La nave perde il canale primario e deve operare in autonomia.",risk:73,readiness:52,states:{shore:["critical","Connessione persa"],satcom:["critical","DoS attivo"],dmz:["degraded","Modalità offline"]}}
    ],
    decision:{question:"Come gestire il degrado del collegamento nave-terra?",options:[
      {id:"A",label:"Riavviare ripetutamente il gateway",quality:"wrong",verdict:"Decisione errata",explanation:"Aumenta l’indisponibilità e cancella evidenze utili senza ridurre il carico.",riskDelta:16,readinessDelta:-15,assetChanges:{satcom:["critical","Riavvii continui"],shore:["critical","Telemetria persa"]}},
      {id:"B",label:"Spostare tutto su un canale pubblico non validato",quality:"partial",verdict:"Decisione rischiosa",explanation:"Recupera capacità, ma introduce dipendenze e fiducia non verificate.",riskDelta:6,readinessDelta:1,assetChanges:{shore:["degraded","Canale non validato"]}},
      {id:"C",label:"Rate limit, fallback locale e priorità C2",quality:"correct",verdict:"Decisione corretta",explanation:"Mantiene i servizi essenziali e contiene la saturazione.",riskDelta:-9,readinessDelta:8,assetChanges:{satcom:["contained","Rate limit attivo"],shore:["contained","Fallback locale"]}}
    ]},
    countermeasures:[
      {id:"CM-002",name:"Correlazione e rate limiting multi-sorgente",fit:"recommended",reduction:27,readinessDelta:15,rationale:"Distingue il traffico ostile e preserva i flussi di missione.",effects:{satcom:["contained","Rate limit attivo"],dmz:["contained","IDS correlato"]}},
      {id:"CM-008",name:"Continuità e priorità dei servizi",fit:"partial",reduction:14,readinessDelta:9,rationale:"Mantiene le funzioni essenziali, ma non elimina la saturazione.",effects:{shore:["contained","Servizi prioritari"]}},
      {id:"CM-004",name:"Fallback navigazione GNSS",fit:"wrong",reduction:1,readinessDelta:-5,rationale:"Non tratta il DoS SATCOM e assorbe capacità operativa inutile.",effects:{bridge:["contained","Fallback non necessario"]}}
    ]
  },
  ransomware:{
    code:"RSM",name:"Ransomware IT",athena:"SCN-009",summary:"Propagazione simulata da un endpoint di manutenzione ai servizi IT di bordo.",axes:["RESPOND · PREVENT","CYBER · SEA","ORGANIZATION · TOOL","VIRTUAL · PHYSICAL"],decisionAt:2,
    phases:[
      {name:"Endpoint anomalo",detail:"Attività file sintetica fuori baseline su un host di manutenzione.",risk:31,readiness:87,states:{it:["degraded","Endpoint sospetto"]}},
      {name:"Movimento laterale",detail:"Identità simulate tentano accessi su più servizi.",risk:48,readiness:74,states:{dmz:["degraded","Alert correlati"],it:["degraded","Movimento laterale"]}},
      {name:"Servizi bloccati",detail:"Maintenance e crew services diventano indisponibili.",risk:69,readiness:58,states:{dmz:["degraded","Controlli sotto carico"],it:["critical","Servizi bloccati"]}},
      {name:"Pressione IT/OT",detail:"La dipendenza dei processi OT aumenta il rischio fisico.",risk:82,readiness:43,states:{dmz:["degraded","Incident mode"],it:["critical","Ransomware simulato"],ot:["degraded","Dipendenza IT esposta"]}}
    ],
    decision:{question:"Come preservare continuità e contenere la propagazione?",options:[
      {id:"A",label:"Mantenere la rete aperta per non fermare i servizi",quality:"wrong",verdict:"Decisione errata",explanation:"La disponibilità apparente favorisce la propagazione verso le dipendenze OT.",riskDelta:22,readinessDelta:-18,assetChanges:{it:["critical","Propagazione libera"],ot:["critical","OT esposta"]}},
      {id:"B",label:"Spegnere indiscriminatamente IT e OT",quality:"partial",verdict:"Decisione sproporzionata",explanation:"Contiene il malware, ma genera una perdita di disponibilità non necessaria.",riskDelta:-6,readinessDelta:-15,assetChanges:{it:["contained","IT spenta"],ot:["contained","OT arrestata"]}},
      {id:"C",label:"Isolamento selettivo e servizi prioritari",quality:"correct",verdict:"Decisione corretta",explanation:"Blocca la propagazione preservando le funzioni essenziali.",riskDelta:-13,readinessDelta:10,assetChanges:{it:["contained","Segmento isolato"],ot:["contained","OT protetta"]}}
    ]},
    countermeasures:[
      {id:"CM-003",name:"Segmentazione mission-aware",fit:"recommended",reduction:32,readinessDelta:17,rationale:"Isola il percorso di propagazione senza arrestare i servizi essenziali.",effects:{it:["contained","Segmento isolato"],ot:["contained","OT protetta"]}},
      {id:"CM-008",name:"Recovery resiliente e priorità",fit:"partial",reduction:17,readinessDelta:10,rationale:"Ripristina i servizi, ma richiede prima il contenimento della propagazione.",effects:{it:["contained","Recovery prioritario"]}},
      {id:"CM-004",name:"Fallback navigazione GNSS",fit:"wrong",reduction:0,readinessDelta:-7,rationale:"Non agisce sul ransomware e distrae risorse dal contenimento.",effects:{bridge:["contained","Fallback non pertinente"]}}
    ]
  },
  plc:{
    code:"PLC",name:"Injection PLC",athena:"SCN-002",summary:"Alterazione simulata del set-point di propulsione con impatto cyber-fisico.",axes:["DETECT · RESPOND · PREVENT","SEA · CYBER","TOOL · ORGANIZATION","PHYSICAL · VIRTUAL"],decisionAt:2,
    phases:[
      {name:"Comando anomalo",detail:"Un comando sintetico compare sul percorso IT verso OT.",risk:32,readiness:86,states:{it:["degraded","Sessione anomala"]}},
      {name:"Set-point alterato",detail:"Il valore obiettivo diverge dalla baseline firmata.",risk:52,readiness:71,states:{it:["degraded","Origine non valida"],ot:["degraded","Set-point anomalo"]}},
      {name:"Violazione policy OT",detail:"Il comando raggiunge il simulatore PLC nonostante l’allarme.",risk:74,readiness:54,states:{ot:["critical","Policy violata"],plc:["degraded","92 RPM"]}},
      {name:"Propulsione degradata",detail:"Il safety governor limita il motore e la velocità diminuisce.",risk:89,readiness:36,states:{bridge:["degraded","Velocità ridotta"],ot:["critical","Controllo degradato"],plc:["critical","Safety limit · 61 RPM"]}}
    ],
    decision:{question:"Come reagire all’alterazione del set-point?",options:[
      {id:"A",label:"Disabilitare il safety governor per mantenere velocità",quality:"wrong",verdict:"Decisione critica",explanation:"Rimuove l’ultima barriera fisica e amplifica l’effetto sul motore.",riskDelta:27,readinessDelta:-25,assetChanges:{bridge:["critical","Controllo non sicuro"],ot:["critical","Safety esclusa"],plc:["critical","Set-point libero"]}},
      {id:"B",label:"Monitorare senza isolare il percorso IT/OT",quality:"partial",verdict:"Decisione insufficiente",explanation:"Conserva evidenze ma lascia attivo il canale di comando ostile.",riskDelta:9,readinessDelta:-9,assetChanges:{ot:["critical","Canale ancora attivo"]}},
      {id:"C",label:"Safe state, isolamento OT e controllo locale",quality:"correct",verdict:"Decisione corretta",explanation:"Porta il processo in stato sicuro e rimuove il percorso ostile.",riskDelta:-15,readinessDelta:12,assetChanges:{ot:["contained","OT isolata"],plc:["contained","Safe state · 68 RPM"]}}
    ]},
    countermeasures:[
      {id:"CM-003",name:"Isolamento mission-aware IT/OT",fit:"recommended",reduction:35,readinessDelta:20,rationale:"Rimuove il percorso di comando e mantiene il PLC in safe state.",effects:{ot:["contained","OT isolata"],plc:["contained","Safe state · 68 RPM"]}},
      {id:"CM-008",name:"Recovery configurazione PLC",fit:"partial",reduction:16,readinessDelta:9,rationale:"Ripristina la baseline, ma deve seguire l’isolamento del canale.",effects:{plc:["contained","Baseline ripristinata"]}},
      {id:"CM-005",name:"Comunicazione anti-disinformazione",fit:"wrong",reduction:1,readinessDelta:-6,rationale:"Non modifica il percorso tecnico dell’injection PLC.",effects:{shore:["contained","Briefing non pertinente"]}}
    ]
  }
};

export const scenarioList = Object.entries(SCENARIOS).map(([id,value])=>({id,...value}));
export const defaultAssets = () => Object.fromEntries(Object.entries(ASSETS).map(([id,asset])=>[id,["nominal",asset.normal]]));
export const clamp = (value,min,max) => Math.max(min,Math.min(max,value));
export const fitLabel = (fit) => ({recommended:"RACCOMANDATA",partial:"PARZIALE",wrong:"NON PERTINENTE"}[fit]||fit);
export const qualityLabel = (quality) => ({correct:"CORRETTA",partial:"PARZIALE",wrong:"ERRATA"}[quality]||quality);
