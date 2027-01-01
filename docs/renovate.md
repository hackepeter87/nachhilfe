# Renovate-Betrieb

Renovate erkennt Updates für npm und das Lockfile, `.nvmrc`, Dockerfile,
Compose sowie GitHub Actions. Es erstellt ausschließlich Pull Requests und
besitzt keine Berechtigung, Branch-Schutz, CI, Releases oder Deployments zu
umgehen. Auto-Merge ist deaktiviert.

## Container-Candidates unveraenderlich pruefen

Lokale Docker-Tags sind Cache-Zustaende und kein Nachweis fuer den aktuellen
Inhalt einer Registry. Vor Aussagen zu CVE- oder Release-Blockern ist deshalb
immer der repositorylokale Pruefpfad auszufuehren:

```bash
npm run security:verify-container-candidates
```

Das Skript liest die Candidate-Tags der `build`- und `runtime`-Stage aus dem
Dockerfile. Es zieht jeden Tag explizit neu, berechnet den aktuellen
Remote-Manifest-Digest aus `docker buildx imagetools inspect --raw`, zieht danach
die Referenz `tag@sha256:...` und verwendet nur diese unveraenderliche Referenz
fuer Laufzeit-, Paket- und HIGH/CRITICAL-Scans. Build- und Runtime-Image werden
getrennt ausgewiesen. Trivy wird standardmaessig als frisch aufgeloestes
`aquasec/trivy:0.77.0`-Image mit einer neuen Datenbank ausgefuehrt.

Die Ausgabe nennt Candidate-Tag, Digest, immutable Referenz, relevante
Laufzeitversionen und Alpine-Pakete. Ein erfolgreicher Scan ist nur Evidenz fuer
die dabei ausgegebenen Digests und den Zeitpunkt des Laufs. Scanner-Funde muessen
mit den offiziellen Alpine-, Node-, Nginx- oder sonstigen zustaendigen
Upstream-Advisories abgeglichen werden. Ohne Registry-Zugriff, Docker,
Scanner-Datenbank oder offizielle Advisory-Evidenz darf weder "Blocker besteht"
noch "Blocker ist behoben" behauptet werden. Das Skript baut, publiziert,
promotet oder deployt keine Images und fuegt keine Suppressionen hinzu.

## Aktivierung

1. Die Mend-Renovate-GitHub-App nur für `hackepeter87/nachhilfe` installieren.
2. Den ersten Onboarding- oder Reconfigure-PR prüfen und alle vier CI-Jobs
   abwarten: `security`, `quality`, `e2e` und `container`.
3. Das Dependency Dashboard kontrollieren. Major-Updates werden erst nach der
   dortigen Freigabe als PR erstellt.

Die Konfiguration wird vor Änderungen mit der zum Einsatz kommenden
Renovate-Version geprüft:

```bash
npx --yes --package renovate@45.61.0 \
  renovate-config-validator --strict renovate.json
```

Ein lokaler read-only Lauf darf keine Branches oder Pull Requests erzeugen:

```bash
RENOVATE_PLATFORM=local RENOVATE_DRY_RUN=full \
RENOVATE_ONBOARDING=false RENOVATE_REQUIRE_CONFIG=required \
  npx --yes --package renovate@45.61.0 renovate
```

Der Referenzlauf erkennt sechs Dateien mit insgesamt 56 Referenzen: npm (24),
`.nvmrc` (1), Dockerfile (2), Compose (1) und GitHub Actions (28). Für die
Online-Auflösung von GitHub-Quellen benötigt ein nicht-lokaler Lauf zusätzlich
ein GitHub-Token.

Für einen privaten Lauf ist ein kurzlebiges Token ausschließlich über die
Umgebung bereitzustellen. Tokens werden weder in Dateien noch in Logs oder
Pull Requests abgelegt.

## Update-Regeln

- Reguläre Updates laufen montags vor 06:00 Uhr in `Europe/Berlin` und müssen
  mindestens drei Tage veröffentlicht sein.
- Sicherheitsupdates sind jederzeit zulässig und erhalten erhöhte Priorität.
- Patch- und Minor-Updates werden nach Runtime, Build/Lint, Tests, Actions und
  Container-Basisimages gruppiert. Major-Updates bleiben einzeln.
- Node und `@types/node` bleiben auf Major 24; TypeScript bleibt unter Major 7.
- `@vitejs/plugin-react` bleibt vorlaeufig exakt auf 6.0.3. Neuere 6.x-Patches
  ziehen ueber die optionale Rolldown-Babel-Integration Babel 8 ein und sind mit
  einer regulaeren `npm install`-Aufloesung nicht installierbar. Es wird weder
  `--force` noch `--legacy-peer-deps` verwendet.
- Das eigene Image in `deploy/compose.yaml` ist ausgeschlossen. Versionierte
  App-Images entstehen ausschließlich durch den manuellen Releaseprozess.
- Installationsskripte sind für Renovate deaktiviert. Lockfile-Updates werden
  wöchentlich reproduzierbar neu aufgelöst.

## Freigabe und Störungen

Jeder Renovate-PR durchläuft die vorhandene CI. Fehlgeschlagene oder fehlende
Checks blockieren den Merge. Release-Tags, GHCR-Publish und Deployments werden
nicht durch Renovate ausgelöst.

Zur vorübergehenden Deaktivierung die GitHub-App für dieses Repository
pausieren oder den Repositoryzugriff entziehen; `renovate.json` bleibt dabei
als nachvollziehbare Konfiguration erhalten. Vor einer erneuten Aktivierung
die Konfiguration wieder strikt validieren. Dependabot-Alerts und
Secret-Scanning bleiben unabhängig von Renovate aktiviert.
