# Spicetify Console

Use Spotify Desktop from the couch, with a console-style layout and optional controller navigation. The project includes three independent Spicetify extensions.

[Read this guide in Italian / Leggi in italiano](README.it.md)

- **Console Shell:** Full-screen Home, Search, Library, and Queue tabs, large cover art, a floating player, and an on-screen keyboard.
- **Controller Nav:** Navigate with a gamepad, see which item has focus, and get button hints. Works with Console Shell or standard Spotify.
- **Auto Update:** Checks for new Spicetify releases and notifies you. It does **not** install updates.

## Install

In Spotify Desktop, open **Marketplace → Extensions**, search for the extensions above, and install the ones you want. Console Shell no longer requires a separate Custom App.

The extensions follow Spotify's display language: Italian for Italian locales, English otherwise. Restart Spotify after changing the language.

## Controls

| Button | Action |
|---|---|
| D-pad / left stick | Move focus |
| Right stick | Scroll the page or tab row |
| A / B | Select / go back |
| X / Y | Play or pause / play the selected item |
| LB / RB | Previous / next track |
| LT / RT | Volume down / up |
| Start | Home |
| L3 / R3 | Search / Queue |
| Select | Toggle Console Shell |

After using the mouse, the first controller input restores the focus indicator without activating an item. Press again to select. The Search tab supports both the on-screen and physical keyboards.

Toggle Console Shell with **Ctrl+Shift+Y** or **Console mode** in the profile menu.

## How update checks work

Auto Update checks when Spotify starts and every 12 hours. You can also check on demand or copy the suggested command from the profile menu. The extension does not run the command or modify system files.

For a standard install, run the suggested command in a terminal: `spicetify upgrade` on older releases or `spicetify self-update` on v3. If you installed Spicetify through a package manager, update it through that package manager instead.

## Migrating from the old Custom App

If you installed the old `console-home` Custom App, remove it before using Console Shell:

```sh
spicetify config custom_apps console-home-
spicetify apply
```

On Windows you can also delete the old `console-home` folder from `%APPDATA%\spicetify\CustomApps`.

## Troubleshooting

- If the controller does not respond, focus Spotify and press a gamepad button after connecting it.
- If Search or Library fails to load, restart Spotify and try again. These pages depend on your existing Spotify session and the data Spotify makes available.
- You do not need a separate developer account or credentials. The extension uses the signed-in Spotify session and keeps loaded library data in memory.
