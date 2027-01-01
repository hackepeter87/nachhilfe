# Container-Candidate-Pruefung vom 12.12.2026

## Anlass und Grenze

Fruehere Wartungsbewertungen konnten einen lokal vorhandenen Mutable-Tag mit
dem aktuellen Registry-Zustand verwechseln. Der neue Pruefpfad hat deshalb alle
Tags frisch gezogen, den Remote-Manifest-Digest ermittelt und Laufzeit-, Paket-
und Scanpruefungen ausschliesslich gegen `tag@sha256:...` ausgefuehrt.

Der neue Pruefpfad veraendert keine Dockerfiles und baut, veroeffentlicht,
promotet oder deployt keine Images. Fuer die separate repositoryuebliche
Abnahme wurde spaeter ein lokales, nicht veroeffentlichtes AMD64-Testimage
gebaut. Die Ergebnisse bewerten nur die unten genannten Digests. Eine spaetere
Bewertung muss den Pruefpfad erneut ausfuehren.

## Frisch aufgeloeste Evidenz

| Rolle | Candidate | Remote-Manifest-Digest | Laufzeit |
| --- | --- | --- | --- |
| Scanner | `aquasec/trivy:0.77.0` | `sha256:6c905f47039ccead7e05e9c452b9a880e02d5a410d7eb6b70fa71fd9f7f54a36` | Trivy 0.77.0, Datenbank beim Lauf neu geladen |
| Build | `node:24.15-alpine` | `sha256:d1b3b4da11eefd5941e7f0b9cf17783fc99d9c6fc34884a665f40a06dbdfc94f` | Node 24.15.0, npm 11.12.1, Alpine 3.23.4, musl 1.2.5-r23 |
| Runtime | `nginxinc/nginx-unprivileged:1.30.6-alpine` | `sha256:f5116ed4606f3eb015dd4a8e28cb9b351476dc0ad4bc6e9f93b19cec130cdf03` | Nginx 1.30.6, musl 1.2.6-r2, nginx 1.30.6-r1, pcre2 10.49-r0, zlib 1.3.2-r0 |

Die Digests stimmen am Prueftag mit den bisherigen Dockerfile-Pins ueberein.
Dieser Zufall macht den lokalen Tag nicht zur Evidenz: Massgeblich ist allein
die erneute Remote-Aufloesung dieses Laufs.

## Scan und offizieller Abgleich

Der frische HIGH/CRITICAL-Scan meldete 44 Funde fuer das Build-Image und 33
Funde fuer das Runtime-Image. Es wurden keine Funde unterdrueckt. Die vollstaendige
maschinenlesbare Ausgabe wird nicht als statische Ausnahme eingecheckt; jeder
Freigabelauf erzeugt sie gegen die dann aktuellen Digests und Scanner-Daten neu.

Mindestens folgende Blocker sind durch zustaendige offizielle Quellen bestaetigt:

- Das Node-Projekt bezeichnet 24.24.0 vom 09.12.2026 als Security-Release fuer
  die 24.x-Linie und nennt mehrere High-Fixes. Der gepruefte Build-Candidate
  enthaelt Node 24.15.0 und ist deshalb kein aktueller Security-Candidate.
- Die offizielle Nginx-Advisory-Seite weist unter anderem CVE-2026-113425 fuer
  0.5.33 bis 1.31.8 aus und nennt 1.30.7 beziehungsweise 1.31.9 als nicht
  verwundbar. Der gepruefte Runtime-Candidate enthaelt Nginx 1.30.6.
- Der Alpine Security Tracker nennt fuer CVE-2026-107891 in Alpine 3.23
  `musl` 1.2.5-r24 als korrigiert; das Build-Image enthaelt 1.2.5-r23.
- Der Alpine Security Tracker nennt fuer CVE-2026-111497 in Alpine 3.23
  `brotli` 1.2.1-r0 als korrigiert; das Runtime-Image enthaelt
  `brotli-libs` 1.2.0-r1.

Offizielle Quellen:

- https://nodejs.org/en/blog/vulnerability/december-2026-security-releases
- https://nodejs.org/en/blog/release/v24.24.0
- https://nginx.org/en/security_advisories.html
- https://security.alpinelinux.org/vuln/CVE-2026-107891
- https://security.alpinelinux.org/vuln/CVE-2026-111497

Die weiteren Scanner-Funde bleiben bis zu einem paketweisen offiziellen
Advisory-Abgleich offen; aus Scanner-Metadaten allein wird keine
Nichtbetroffenheit abgeleitet. Damit bleiben Container-Release und Promotion
blockiert, bis aktualisierte Candidates frisch aufgeloest, immutable geprueft
und ohne ungeklaerte HIGH/CRITICAL-Befunde abgenommen wurden.

Der repositoryuebliche frische AMD64-Build fuehrte das vorhandene `apk upgrade`
aus. Im daraus entstandenen finalen Runtime-Image waren die zuvor betroffenen
OS-Pakete aktualisiert (unter anderem musl 1.2.6-r3, Brotli 1.2.1-r0, OpenSSL
3.5.10-r0 und zlib 1.4-r0). Ein erneuter HIGH/CRITICAL-Scan dieses finalen
Images meldete weiterhin sechs Nginx-Funde: CVE-2026-113425,
CVE-2026-121810, CVE-2026-123007 und CVE-2026-123633 als kritisch sowie
CVE-2026-118899 und CVE-2026-123634 als hoch. Der Scanner nennt fuer alle
Nginx 1.30.7-r0 als Fixstand; der Container enthaelt 1.30.6-r1. Mindestens
CVE-2026-113425 ist durch die offizielle Nginx-Advisory-Seite bestaetigt.
