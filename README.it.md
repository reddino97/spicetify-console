# Spicetify Console

[English](README.md) · Italiano

Spotify desktop in stile console, da usare anche col controller. Tre estensioni, installabili dal Marketplace di Spicetify con un clic:

- **Console Shell**: barra a schede (Home, Cerca, Libreria, Coda), player flottante, niente sidebar, pagine a schermo intero con copertine grandi e tastiera su schermo per la ricerca.
- **Controller Nav**: navigazione con il gamepad (Gamepad API), anello di focus e suggerimenti dei tasti. Si usa insieme alla Console, ma funziona anche da sola.
- **Auto Update**: controlla all'avvio e poi ogni 12 ore se è uscita una nuova versione di Spicetify e avvisa dal client.

## Installazione

1. Apri Spotify, vai su **Marketplace** → **Extensions**.
2. Cerca "Console Shell", "Controller Nav" e "Auto Update" e premi **Install** per ciascuna estensione.

Nessun altro passaggio: la Console non ha più bisogno di una Custom App.

## Controlli

| Tasto | Azione |
|---|---|
| D-pad / stick sinistro | Muove il focus |
| Stick destro | Scorre la pagina o la riga di schede |
| A | Seleziona |
| B | Indietro (dalle pagine della Console torna alla Home) |
| X | Play / Pausa |
| Y | Riproduci l'elemento selezionato |
| LB / RB | Traccia precedente / successiva |
| LT / RT | Volume giù / su |
| Start | Home |
| L3 | Cerca |
| R3 | Coda |
| Select | Attiva / disattiva la Console |

Al primo input del controller dopo aver usato il mouse, il programma mostra il focus senza attivare subito un elemento: premi di nuovo il tasto desiderato per selezionarlo. Scollegando il controller, il focus gamepad viene rimosso; ricollegandolo, i tasti ripartono senza input bloccati.

La Console si adatta anche a finestre strette: le righe di copertine scorrono orizzontalmente e la tastiera su schermo riduce le dimensioni. Puoi usare la tastiera fisica nella pagina Cerca oltre ai tasti a schermo.

Da tastiera: **Ctrl+Maiusc+Y** attiva o disattiva la Console. Si può anche usare la voce "Modalità Console" nel menu del profilo.

## Auto Update

Auto Update confronta la versione di Spicetify installata con l'ultima release ufficiale. Controlla automaticamente all'avvio e ogni 12 ore; dal menu del profilo puoi anche avviare un controllo immediato o copiare il comando suggerito.

Per sicurezza, l'estensione non avvia programmi né modifica file di sistema: Spotify non espone alle estensioni un'API per eseguire il CLI. Se viene trovato un aggiornamento, usa il comando copiato nel terminale. Per installazioni standard suggerisce `spicetify upgrade`; con Spicetify v3 suggerisce `spicetify self-update`. Se hai installato Spicetify tramite un package manager, usa invece il package manager.

## Se avevi la vecchia versione con la Custom App

Rimuovila, ora è inclusa nella Console Shell:

```
spicetify config custom_apps console-home-
spicetify apply
```

Poi elimina la cartella `console-home` da `%APPDATA%\spicetify\CustomApps`.

## Note

- Le pagine usano la sessione Spotify già aperta: non serve creare un account sviluppatore né inserire credenziali nell'estensione.
- L'estensione non salva token o password. I dati caricati dalla libreria restano in memoria finché Spotify è aperto.
- Alcuni contenuti potrebbero non apparire se Spotify limita una API o la sessione è scaduta. Se la ricerca non riesce, riavvia Spotify e riprova.
- Controller Nav usa la Gamepad API: se non rileva il controller, premi un tasto dopo averlo collegato e verifica che Spotify abbia il focus.
