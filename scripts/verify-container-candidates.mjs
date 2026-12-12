import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'

const DEFAULT_PLATFORM = 'linux/amd64'
const DEFAULT_SCANNER = 'aquasec/trivy:0.77.0'

function fail(message) {
  throw new Error(message)
}

function run(command, args, { capture = false, env = process.env } = {}) {
  const result = spawnSync(command, args, {
    encoding: capture ? null : 'utf8',
    env,
    maxBuffer: 20 * 1024 * 1024
  })

  if (result.error) fail(`${command} konnte nicht gestartet werden: ${result.error.message}`)
  if (result.status !== 0) {
    const stderr = Buffer.isBuffer(result.stderr) ? result.stderr.toString('utf8') : result.stderr
    const stdout = Buffer.isBuffer(result.stdout) ? result.stdout.toString('utf8') : result.stdout
    fail(`${command} ${args.join(' ')} fehlgeschlagen (${result.status}).\n${stderr || stdout}`.trim())
  }

  return capture ? result.stdout : result.stdout.trim()
}

export function parseDockerfileCandidates(dockerfile) {
  const stages = new Map()

  for (const line of dockerfile.split(/\r?\n/)) {
    const match = line.match(/^FROM\s+([^\s]+)\s+AS\s+(build|runtime)\s*$/i)
    if (match) stages.set(match[2].toLowerCase(), match[1].split('@')[0])
  }

  if (!stages.has('build') || !stages.has('runtime')) {
    fail('Dockerfile muss Build- und Runtime-Stage mit getaggten Candidate-Images enthalten.')
  }

  return { build: stages.get('build'), runtime: stages.get('runtime') }
}

export function digestManifest(rawManifest) {
  return `sha256:${createHash('sha256').update(rawManifest).digest('hex')}`
}

function immutableReference(tag, digest) {
  return `${tag.split('@')[0]}@${digest}`
}

function runtimeProbe(role) {
  if (role === 'build') {
    return [
      'set -eu',
      'printf "node=%s\\n" "$(node --version)"',
      'printf "npm=%s\\n" "$(npm --version)"',
      'printf "openssl=%s\\n" "$(openssl version 2>/dev/null || echo unavailable)"',
      'printf "libc=%s\\n" "$(ldd --version 2>&1 | head -n 1 || true)"',
      'printf "packages\\n"',
      "apk info -v | grep -E '^(busybox|libcrypto3|libssl3|musl|nodejs|npm|openssl|ssl_client|zlib)(-|$)' || true"
    ].join('; ')
  }

  return [
    'set -eu',
    'printf "nginx=%s\\n" "$(nginx -v 2>&1)"',
    'printf "openssl=%s\\n" "$(openssl version 2>/dev/null || echo unavailable)"',
    'printf "libc=%s\\n" "$(ldd --version 2>&1 | head -n 1 || true)"',
    'printf "packages\\n"',
    "apk info -v | grep -E '^(brotli-libs|busybox|curl|libcrypto3|libcurl|libexpat|libssl3|libxml2|libxslt|musl|nginx|nginx-module|openssl|pcre2|ssl_client|zlib)(-|$)' || true"
  ].join('; ')
}

export function resolveFreshImage({ docker, tag, platform, env }) {
  run(docker, ['pull', '--platform', platform, tag], { env })
  const rawManifest = run(docker, ['buildx', 'imagetools', 'inspect', '--raw', tag], { capture: true, env })
  const digest = digestManifest(rawManifest)
  const reference = immutableReference(tag, digest)
  run(docker, ['pull', '--platform', platform, reference], { env })
  return { tag, digest, reference }
}

function inspectCandidate({ docker, role, image, platform, env }) {
  const versions = run(docker, [
    'run', '--rm', '--platform', platform, '--entrypoint', '/bin/sh', image.reference,
    '-c', runtimeProbe(role)
  ], { env })

  process.stdout.write(`\n[${role}]\n`)
  process.stdout.write(`candidate=${image.tag}\n`)
  process.stdout.write(`digest=${image.digest}\n`)
  process.stdout.write(`immutable=${image.reference}\n`)
  process.stdout.write(`${versions}\n`)
}

function scanCandidate({ docker, scanner, candidate, platform, env }) {
  const reportBuffer = run(docker, [
    'run', '--rm', '--platform', platform, scanner.reference,
    'image', '--scanners', 'vuln', '--severity', 'HIGH,CRITICAL',
    '--ignore-unfixed=false', '--format', 'json', '--quiet', '--skip-version-check',
    candidate.reference
  ], { capture: true, env })
  const report = JSON.parse(reportBuffer.toString('utf8'))
  const findings = (report.Results ?? []).flatMap((result) =>
    (result.Vulnerabilities ?? []).map((finding) => ({
      id: finding.VulnerabilityID,
      package: finding.PkgName,
      installed: finding.InstalledVersion,
      fixed: finding.FixedVersion || 'kein Fix angegeben',
      severity: finding.Severity,
      source: finding.PrimaryURL || ''
    })))

  process.stdout.write(`scan_high_critical=${findings.length}\n`)
  for (const finding of findings) {
    process.stdout.write(`finding=${finding.id} package=${finding.package} installed=${finding.installed} fixed=${finding.fixed} severity=${finding.severity} advisory=${finding.source}\n`)
  }
  return findings
}

export function verifyCandidates({
  docker = process.env.DOCKER_BIN || 'docker',
  dockerfile = process.env.CANDIDATE_DOCKERFILE || 'Dockerfile',
  platform = process.env.CANDIDATE_PLATFORM || DEFAULT_PLATFORM,
  scannerTag = process.env.TRIVY_IMAGE || DEFAULT_SCANNER,
  env = process.env
} = {}) {
  const candidates = parseDockerfileCandidates(readFileSync(dockerfile, 'utf8'))
  const scanner = resolveFreshImage({ docker, tag: scannerTag, platform, env })

  process.stdout.write('[scanner]\n')
  process.stdout.write(`candidate=${scanner.tag}\n`)
  process.stdout.write(`digest=${scanner.digest}\n`)
  process.stdout.write(`immutable=${scanner.reference}\n`)

  const allFindings = []
  for (const role of ['build', 'runtime']) {
    const image = resolveFreshImage({ docker, tag: candidates[role], platform, env })
    inspectCandidate({ docker, role, image, platform, env })
    allFindings.push(...scanCandidate({ docker, scanner, candidate: image, platform, env }).map((finding) => ({ role, ...finding })))
  }

  if (allFindings.length > 0) {
    fail(`${allFindings.length} HIGH/CRITICAL-Fund(e) blockieren eine Freigabe bis zum Abgleich mit offiziellen Advisories.`)
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    verifyCandidates()
  } catch (error) {
    process.stderr.write(`Container-Candidate-Pruefung fehlgeschlagen: ${error.message}\n`)
    process.exitCode = 1
  }
}
