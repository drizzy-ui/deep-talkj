# Deep Talkj V3 – Koyeb Online-Server

## Einmalige Einrichtung
1. Neues GitHub-Repository `deep-talkj` erstellen und den Inhalt dieses ZIP (nicht den ZIP-Ordner selbst) hochladen. `package.json`, `package-lock.json`, `server.js`, `public/` müssen im Hauptverzeichnis liegen. Keine geheimen Daten in GitHub speichern.
2. Mit einem Elternteil, falls erforderlich, ein Koyeb-Konto einrichten. In https://app.koyeb.com einen Web Service erstellen und GitHub als Quelle auswählen. Repository `deep-talkj`, Branch `main`, Buildpack (Node.js), Run Command `npm start` wählen. Wenn kein Run Command abgefragt wird, erkennt der Node-Buildpack den Startbefehl aus package.json.
3. Instance: ausdrücklich **Free**, Region Frankfurt, eine Instanz. Exposed Port 8000, HTTP, Route `/`. Umgebungsvariable `PORT=8000` hinzufügen (falls nicht automatisch gesetzt). HTTP-Healthcheck `/health` auf Port 8000. Keine kostenpflichtigen Ressourcen auswählen.
4. Geheimnis `ROOM_SECRET` als Umgebungsvariable/Secret setzen: mindestens 32 zufällige Zeichen, z.B. mit dem Passwortgenerator eines Passwortmanagers erzeugen. Nicht öffentlich posten und nicht in die App eintragen. Bei Redeploy denselben Wert behalten. Ohne dieses Geheimnis bleiben Räume nur bis zum nächsten Serverneustart wiederverwendbar. Raumcodes sind Zugangsschlüssel; nicht öffentlich teilen.
5. Deploy wählen. Sobald der Dienst Healthy ist, die öffentliche HTTPS-Adresse kopieren. `/health` im Browser zeigt JSON mit `ok:true`, `version:3`, `persistent:true` (bei gesetztem ROOM_SECRET).
6. Deep-Talkj-V3.exe öffnen, Server -> HTTPS-Adresse einfügen -> Verbinden. Danach Server -> EXE für Freunde erstellen. Die exportierte EXE enthält die Adresse und verbindet sich beim nächsten Start automatisch. Auf bereits eingerichteten PCs kann eine zuvor gespeicherte Serveradresse Vorrang haben; dort ggf. einmal Server wechseln.

## Hinweise
- Koyeb Free kann nach einer Stunde ohne Traffic schlafen; beim nächsten Start kann die Verbindung länger dauern. Wenn nötig nach dem Aufwachen erneut auf Verbinden klicken. GitHub Pages ist kein Node.js-Host.
- Private Räume mit bis zu acht Personen. Der Server verwaltet Einladungen und Signalisierung, Chat wird nicht dauerhaft gespeichert. Die neue App speichert Kontakte, Profilfarbe und Gruppen lokal, es gibt noch keine kontenübergreifende Freundesliste. Keine alten V2-Einladungscodes übernehmen; nach Aktualisierung neue Räume erstellen.
- Audio per WebRTC/STUN. Einige Netzwerke benötigen einen separat eingerichteten TURN-Relay (`ICE_SERVERS_JSON` serverseitig); der kostenlose Koyeb-Server ist kein TURN-Relay. Direkte Verbindungen können IP-Adressen zwischen Teilnehmern offenlegen. Nur mit vertrauten Freunden verbinden.
- Windows-App benötigt Microsoft WebView2 Runtime, keine Node.js-Installation. Die EXE ist nicht digital signiert; Windows kann warnen. Virenschutz nicht ausschalten.
- Lokaler Entwicklertest: `npm ci`, `npm start` (Node.js 20+), standardmäßig Port 8765. Für einen rein lokalen Test `HOST=127.0.0.1` setzen.
