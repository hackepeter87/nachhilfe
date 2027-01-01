# Sichere Software- und Container-Wartung 0.32.16

Releaseumfang: App 0.32.16, Katalog 0.31.7, Schema 20.

## Änderungen

- Node 24 LTS steigt auf 24.24.0. React, Vite, Vitest, Playwright, ESLint,
  Testing Library und weitere kompatible Abhängigkeiten sind aktualisiert.
- Gepinnte transitive Fixstände für `cross-spawn`, `glob`, `minimatch`,
  `parse5`, `semver` und `terser` beseitigen alle bekannten npm-Funde ab
  Schweregrad `moderate`.
- Das Build-Image verwendet den frisch aufgelösten Node-Digest
  `sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f`.
- Das Runtime-Image wechselt vom archivierten Namespace auf das offizielle
  `nginx/nginx-unprivileged` 1.30.9 mit dem frisch aufgelösten Digest
  `sha256:b9d79d7aac95e04034fa9db151ec63d82bf3f9dd5fdeca24407901e1e9ff8509`.
- Build- und Runtime-Stage aktualisieren ihre Alpine-Pakete. Der globale
  npm-Baum wird nach dem Build entfernt, weil er nicht zum Zielartefakt gehört.
- Der neue repositorylokale Prüfpfad zieht Candidate-Tags frisch, löst deren
  Remote-Manifest-Digest auf und prüft Versionen sowie CVEs ausschließlich
  gegen `tag@sha256:...`.
- Renovate 45.61.0, GitHub Actions und die dokumentierte Wartungsroutine sind
  aktualisiert. Auto-Merge, Release und Deployment bleiben ausgeschlossen.

Aufgaben, Katalog, Lernlogik, IndexedDB-Struktur und gespeicherte Profile
bleiben unverändert.

## Freigabe

Für den Wartungsstand erfolgreich geprüft:

- Katalog- und Curriculum-Abgleich
- Typecheck und ESLint
- 529 Unit- und Komponententests
- 22 Chromium-, WebKit-, Offline- und mobile Browser-Szenarien in Remote-CI
- Produktionsbuild, PWA-Precache und Compose-Konfiguration
- npm Audit ohne Funde ab `moderate`
- getrennte Trivy-Scans der finalen Build- und Runtime-Stage mit jeweils null
  HIGH/CRITICAL-Funden
- gehärteter Runtime-Start, Healthcheck und HTTP-Test

Zielartefakte:

- Git-Tag und veröffentlichtes GitHub Release `v0.32.16`
- `ghcr.io/hackepeter87/nachhilfe:0.32.16`, ausschließlich `linux/amd64`
- zusätzliche Tags `sha-<kurzsha>` und `latest` auf demselben Manifest

Rollback: `ghcr.io/hackepeter87/nachhilfe:0.32.15` verwenden. Browserprofil und
Lernstand bleiben bei diesem Release erhalten.

## Grenzen

- Eine vollständige Abnahme von 0.32.16 auf einem echten iPhone ist nicht
  erfolgt; WebKit bleibt eine Mobile-Safari-Näherung.
- Eine externe Lehrkraftprüfung und Unterrichtserprobung sind weiterhin nicht
  erfolgt.
- Das Produktionsbundle liegt weiterhin über der Vite-Warngrenze von 500 kB.
  Diese Wartung verändert keine Laufzeitfunktion und behandelt Performance
  nicht als Nebenaufgabe.
