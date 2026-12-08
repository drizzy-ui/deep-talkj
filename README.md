# Deep Talkj – Online-Server

1. Ein neues GitHub-Repository erstellen. Alle Dateien **aus** diesem ZIP in dessen Hauptverzeichnis hochladen (server.js, package.json, package-lock.json, public/).
2. Auf Render.com einen Web Service mit diesem Repository verbinden. Falls ein Konto oder ein Vertrag eine Zustimmung erfordert, mit einem Elternteil einrichten.
3. Einstellungen: Runtime Node, Build Command `npm ci`, Start Command `npm start`, Root Directory leer, Health Check Path `/health`, eine Instanz. Für einen privaten Test den kostenlosen Tarif auswählen, sofern verfügbar. Keine Zahlungsdaten nötig, wenn die kostenlose Einrichtung ohne sie angeboten wird.
4. Die erzeugte HTTPS-Adresse (onrender.com) in Deep-Talkj.exe eintragen. Freunde verwenden dieselbe Adresse und erhalten den privaten Raumcode von dir.

Die EXE benötigt Edge oder Chrome (ansonsten Standardbrowser). Auf den PCs der Nutzer wird Node.js nicht benötigt. GitHub Pages allein genügt nicht. Der kostenlose Server kann bei Inaktivität schlafen oder neu starten. Räume werden im Arbeitsspeicher gehalten und gehen dabei verloren. Es gibt keine öffentliche Raumliste und keine dauerhaften Accounts. Nur Codes an vertraute Freunde weitergeben.

Audio läuft über WebRTC mit STUN; bei manchen Netzwerken ist ein TURN-Relay erforderlich. Dieses ist nicht enthalten. ICE_SERVERS_JSON kann serverseitig konfiguriert werden, vorzugsweise mit kurzlebigen TURN-Zugangsdaten. Direkte WebRTC-Verbindungen können IP-Adressen zwischen Teilnehmern offenlegen.

Lokaler Entwicklertest: Node.js 20+ installieren, `npm start` und http://localhost:8765 öffnen. Für lokale Nutzung ausschließlich auf dem eigenen PC HOST=127.0.0.1 setzen.
