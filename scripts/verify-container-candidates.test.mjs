import { createHash } from 'node:crypto'
import { chmodSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'
import { describe, expect, it } from 'vitest'

function manifestDigest(reference) {
  const manifest = Buffer.from(`{"reference":"${reference}"}\n`)
  return `sha256:${createHash('sha256').update(manifest).digest('hex')}`
}

describe('verify-container-candidates', () => {
  it('pullt jeden Tag frisch und prueft nur immutable Referenzen', () => {
    const directory = mkdtempSync(join(tmpdir(), 'candidate-verification-'))
    const log = join(directory, 'docker.log')
    const dockerfile = join(directory, 'Dockerfile')
    const fakeDocker = join(directory, 'docker')

    writeFileSync(dockerfile, [
      'FROM registry.example/build:1 AS build',
      'FROM registry.example/runtime:2 AS runtime',
      ''
    ].join('\n'))
    writeFileSync(fakeDocker, `#!/bin/sh
set -eu
printf '%s\\n' "$*" >> "$DOCKER_LOG"
if [ "$1 $2 $3 $4" = "buildx imagetools inspect --raw" ]; then
  printf '{"reference":"%s"}\\n' "$5"
elif [ "$1" = "run" ]; then
  case "$*" in
    *" image --scanners "*) printf '{"Results":[]}\\n' ;;
    *) printf 'versions-ok\\n' ;;
  esac
fi
`)
    chmodSync(fakeDocker, 0o755)

    const execution = spawnSync(process.execPath, ['scripts/verify-container-candidates.mjs'], {
      cwd: process.cwd(),
      encoding: 'utf8',
      env: {
        ...process.env,
        DOCKER_BIN: fakeDocker,
        DOCKER_LOG: log,
        CANDIDATE_DOCKERFILE: dockerfile,
        TRIVY_IMAGE: 'registry.example/trivy:3',
        CANDIDATE_PLATFORM: 'linux/amd64'
      }
    })

    expect(execution.status, execution.stderr).toBe(0)
    const calls = readFileSync(log, 'utf8').trim().split('\n')
    const tags = [
      'registry.example/trivy:3',
      'registry.example/build:1',
      'registry.example/runtime:2'
    ]

    for (const tag of tags) {
      const immutable = `${tag}@${manifestDigest(tag)}`
      expect(calls).toContain(`pull --platform linux/amd64 ${tag}`)
      expect(calls).toContain(`pull --platform linux/amd64 ${immutable}`)
    }

    const buildImmutable = `registry.example/build:1@${manifestDigest('registry.example/build:1')}`
    const runtimeImmutable = `registry.example/runtime:2@${manifestDigest('registry.example/runtime:2')}`
    const scannerImmutable = `registry.example/trivy:3@${manifestDigest('registry.example/trivy:3')}`
    expect(calls.some((call) => call.startsWith(`run --rm --platform linux/amd64 --entrypoint /bin/sh ${buildImmutable} `))).toBe(true)
    expect(calls.some((call) => call.startsWith(`run --rm --platform linux/amd64 --entrypoint /bin/sh ${runtimeImmutable} `))).toBe(true)
    expect(calls.some((call) => call.startsWith(`run --rm --platform linux/amd64 ${scannerImmutable} image `) && call.endsWith(buildImmutable))).toBe(true)
    expect(calls.some((call) => call.startsWith(`run --rm --platform linux/amd64 ${scannerImmutable} image `) && call.endsWith(runtimeImmutable))).toBe(true)
    expect(calls.some((call) => /--entrypoint \/bin\/sh registry\.example\/(?:build:1|runtime:2) -c/.test(call))).toBe(false)
    expect(calls.some((call) => / image .* registry\.example\/(?:build:1|runtime:2)$/.test(call))).toBe(false)
  })
})
