# Spicetify Console

Spotify desktop in stile console, da usare anche col controller. Due estensioni, installabili dal Marketplace di Spicetify con un clic:

- **Console Shell**: barra a schede (Home, Cerca, Libreria, Coda), player flottante, niente sidebar, pagine a schermo intero con copertine grandi e tastiera su schermo per la ricerca.
- **Controller Nav**: navigazione con il gamepad (Gamepad API), anello di focus e suggerimenti dei tasti. Si usa insieme alla Console, ma funziona anche da sola.

## Installazione

1. Apri Spotify, vai su **Marketplace** → **Extensions**.
2. Cerca "Console Shell" e premi **Install**. Ripeti per "Controller Nav".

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
