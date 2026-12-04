# Architettura federata

```text
┌──────────────────┐   scenario / decisione   ┌──────────────────┐
│ TRIDENT SHIELD   │ ───────────────────────▶ │ ATHENA           │
│ Exercise control │                          │ Decision support │
└────────┬─────────┘                          └────────┬─────────┘
         │ inject / fase                               │ contromisura
         └──────────────────┐              ┌───────────┘
                            ▼              ▼
                         ┌──────────────────┐
                         │ NEREIDE         │
                         │ Digital twin    │
                         └────────┬─────────┘
                                  │ stato / rischio / readiness
                                  └──────────────▶ tutti i sistemi
```

## Separazione

Ogni sistema possiede una pagina, uno stato UI e una responsabilità distinti. Le pagine possono essere aperte in schede separate senza perdere la comunicazione.

## Comunicazione

`shared/event-bus.js` usa `BroadcastChannel` e uno storico `localStorage` condiviso. Gli eventi principali sono:

- `scenario.selected`;
- `attack.phase`;
- `decision.made`;
- `countermeasure.evaluated`;
- `countermeasure.applied`;
- `countermeasure.preview.cancelled`;
- `twin.previewed`;
- `twin.updated`;
- `system.reset`.

Lo storico permette a un sistema aperto successivamente di ricostruire lo stato corrente.

## Decisioni errate

Ogni scenario contiene tre corsi d’azione: corretto, parziale ed errato. Una decisione trasporta:

- variazione di rischio;
- variazione di mission readiness;
- asset e stati da modificare;
- spiegazione causale.

NEREIDE applica la conseguenza al twin e pubblica il nuovo quadro. ATHENA visualizza la valutazione e consente anche l’applicazione deliberata di una misura non pertinente, rendendone visibile il costo operativo.

## Struttura del repository

```text
index.html
ATHENA/
NEREIDE/
TRIDENT_SHIELD_DEMO/
shared/
```

La pagina principale riunisce le tre interfacce, che hanno ciascuna il proprio `index.html`, `styles.css` e `app.js`. La cartella `shared/` contiene il bus degli eventi, il modello della simulazione e gli stili condivisi.
