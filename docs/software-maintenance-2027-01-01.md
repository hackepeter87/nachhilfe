# Software-Wartung vom 01.01.2027

## Umfang

Die Wartung aktualisiert direkte und transitive npm-Abhaengigkeiten, Node 24
LTS, beide Container-Basisimages und gepinnte GitHub Actions. Sie veroeffentlicht
kein Image, erstellt kein Release und veraendert kein Deployment.

## Aktualisierte Laufzeit und Toolchain

- Node 24.24.0 und npm 11.21.3
- React und React DOM 19.3.1, Vite 8.4.6 und Vitest 5.1.2
- ESLint 10.17.0 und typescript-eslint 8.79.0
- Playwright 1.66.1 sowie aktualisierte Testing-Library-Pakete
- Nginx 1.30.9 aus dem offiziellen Image `nginx/nginx-unprivileged`
- Renovate 45.61.0 fuer die dokumentierte Validierung und lokale Simulation

TypeScript bleibt auf 6.0.3, solange typescript-eslint nur Versionen kleiner
6.1 unterstuetzt. `@vitejs/plugin-react` bleibt auf 6.0.3, weil neuere
6.x-Patches bei einer regulaeren npm-Aufloesung einen nicht erfuellbaren
optionalen Babel-8-Peer erzwingen. Diese Grenzen sind in Renovate technisch
abgebildet; Peer-Pruefungen werden nicht umgangen.

## Frisch aufgeloeste Container-Candidates

Alle Tags wurden vor der Bewertung neu gezogen und anschliessend nur ueber ihre
immutable Referenz geprueft:

| Rolle | Candidate | Remote-Manifest-Digest | Laufzeit vor dem Stage-Build |
| --- | --- | --- | --- |
| Scanner | `aquasec/trivy:0.77.0` | `sha256:6c905f47039ccead7e05e9c452b9a880e02d5a410d7eb6b70fa71fd9f7f54a36` | Trivy 0.77.0 |
| Build | `node:24.24-alpine` | `sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f` | Node 24.24.0, npm 11.21.3 |
| Runtime | `nginx/nginx-unprivileged:1.30.9-alpine` | `sha256:b9d79d7aac95e04034fa9db151ec63d82bf3f9dd5fdeca24407901e1e9ff8509` | Nginx 1.30.9 |

Der Candidate-Scan meldete 26 HIGH/CRITICAL-Funde im unveraenderten
Node-Basisimage und neun im unveraenderten Nginx-Basisimage. Deshalb fuehren
Build- und Runtime-Stage jeweils `apk upgrade --no-cache` aus. Massgeblich fuer
die Freigabe ist der anschliessende getrennte Scan der tatsaechlich gebauten
Stages, nicht ein lokaler Mutable-Tag und nicht das unveraenderte Basisimage.

Der erste Scan der aktualisierten Build-Stage fand danach noch 23 Befunde im
globalen, vom Node-Image mitgelieferten npm-Baum: `tar` 7.5.22 und `promzard`
3.0.1. Diese Pakete stammen nicht aus dem Projekt-Lockfile. npm wird nur fuer
Installation und Build benoetigt und deshalb nach dem Build aus der fertigen
Build-Stage entfernt; es gelangt ohnehin nicht in die Runtime-Stage. Es wurde
keine Scanner-Ausnahme angelegt.

Das lokal gebaute, nicht veroeffentlichte Runtime-Testimage enthielt Nginx
1.30.9-r1, musl 1.2.6-r5, OpenSSL 3.5.10-r0, Brotli 1.2.1-r0, PCRE2 10.49-r0
und zlib 1.4-r0. Der frische Trivy-Scan dieses Images meldete null
HIGH/CRITICAL-Funde. Der Container startete mit schreibgeschuetztem Root-Dateisystem,
ohne Linux-Capabilities und mit `no-new-privileges`; Healthcheck und HTTP-Test
waren erfolgreich.

Nach der Entfernung des nicht mehr benoetigten globalen npm-Baums meldete auch
der getrennte Scan der finalen Build-Stage null HIGH/CRITICAL-Funde. Damit sind
Build- und Runtime-Stage separat mit derselben frisch geladenen Scanner-Datenbank
geprueft.

## npm- und Teststatus

`npm audit` meldet keine Funde ab `moderate`. Gepinnte Overrides aktualisieren
die betroffenen transitiven Pakete `cross-spawn`, `glob`, `minimatch`, `parse5`,
`semver` und `terser`, ohne die Audit-Grenze zu senken.

- Katalog- und Curriculum-Pruefung: bestanden
- Typecheck und Lint: bestanden
- Unit-Tests: 529 bestanden
- Produktionsbuild: bestanden
- Mobile E2E: 21 von 22 bestanden

Der verbleibende E2E-Fehler ist der bekannte Timeout des vollstaendigen
Rundenlaufs aus Issue #189. Alle gezielten mobilen Darstellungs-, PWA- und
WebKit-Tests bestehen. Issue #189 bleibt daher ein gesondertes Release-Gate;
der Fehler wird nicht als erfolgreicher Dependency-Check umgedeutet.

## Release-Grenze

Diese Wartung ist erst nach gruenem Remote-CI und Review mergebar. Release,
Image-Publishing, Promotion und Produktion bleiben dem bestehenden manuellen
Freigabeprozess vorbehalten.
