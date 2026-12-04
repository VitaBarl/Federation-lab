# ATHENA–NEREIDE–TRIDENT Fusion

Laboratorio locale composto da tre sistemi autonomi ma comunicanti:

- `TRIDENT_SHIELD_DEMO/` — genera scenario, fasi e decision point;
- `ATHENA/` — valuta la decisione e propone contromisure, comprese alternative parziali o non pertinenti;
- `NEREIDE/` — applica gli eventi al digital twin e mostra la catena degli effetti cyber-fisici.

La pagina principale visualizza i tre sistemi affiancati. Ogni sistema può anche essere aperto separatamente e continua a comunicare attraverso il bus locale del browser.

## Avvio in locale

L’applicazione è statica e usa moduli JavaScript nativi del browser. Su macOS, con Python 3 disponibile, fare doppio clic su `AVVIA_LAB.command` e lasciare aperto Terminale.

Su qualsiasi piattaforma con Python 3, eseguire questo comando dalla cartella che contiene `index.html`:

```bash
python3 -m http.server 8790 --bind 127.0.0.1
```

Aprire [Fusion nel browser](http://127.0.0.1:8790/). Per interrompere il server, premere Ctrl+C nel terminale.

## Caricamento su GitHub

Caricare il contenuto di questa cartella nella radice del repository, mantenendo la struttura delle sottocartelle. `index.html` è il punto di ingresso. Le tre interfacce e il bus condiviso devono essere serviti dallo stesso indirizzo, con lo stesso protocollo e la stessa porta.

## Esercitazione

1. In TRIDENT selezionare uno scenario e avanzare fino al decision point.
2. Scegliere una decisione corretta, parziale o errata.
3. ATHENA riceve la decisione e ne espone il nesso causale con rischio e readiness.
4. Valutare una contromisura raccomandata, parziale o non pertinente: NEREIDE passa immediatamente in modalità **ANTEPRIMA**, mostrando rischio, readiness e asset previsti senza modificare lo stato reale.
5. Autorizzare l’applicazione per rendere effettivo il quadro simulato, oppure annullare l’anteprima e tornare allo stato cyber-fisico precedente.
6. La pagina federata conserva la sequenza completa sul registro eventi.

Le decisioni errate sono intenzionalmente selezionabili: il sistema mostra propagazione aggiuntiva, incremento del rischio, perdita di mission readiness e asset cyber-fisici coinvolti.

L’[architettura](docs/ARCHITETTURA.md) documenta il flusso degli eventi tra i sistemi.

## Sicurezza

Tutti gli attacchi sono trasformazioni di stato nel browser. Il laboratorio non genera traffico offensivo, non esegue exploit, non cifra file e non interagisce con apparati reali.
