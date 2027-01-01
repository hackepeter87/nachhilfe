# Repository-Regeln

- Lokale Docker-Tag-Zustaende duerfen nie als Nachweis fuer den Zustand einer Registry oder einen CVE-Fixstand dienen. Candidate-Tags muessen vor jeder Bewertung frisch aus der Registry gezogen, auf ihren Remote-Manifest-Digest aufgeloest und anschliessend ausschliesslich als `tag@sha256:...` geprueft werden.
- Releases, Image-Publishing, Promotionen und produktive Deployments erfolgen nur ueber die dokumentierten Freigabeprozesse und niemals als Nebenwirkung einer Wartungspruefung.
- Fuer Repository-Navigation die installierte, versionsgleiche ProjectAtlas-Skill und deren inkrementelle Freshness-Regeln verwenden. `atlas init` nur ausfuehren, wenn der projektlokale Zustand fehlt.
