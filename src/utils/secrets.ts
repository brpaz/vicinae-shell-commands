const SECRET_WORDS =
  'TOKEN|SECRET|PASSWORD|PASSWD|API_?KEY|ACCESS_?KEY|PRIVATE_?KEY|CREDENTIAL';
const SECRET_NAME = `[A-Za-z0-9_]*(?:${SECRET_WORDS})[A-Za-z0-9_]*`;

// Values that only reference another variable or command (`$X`, "$(pass ...)")
// don't contain a literal secret, so each pattern requires a literal value.
const NOT_A_REFERENCE = `(?!["']?\\$)`;

const SECRET_PATTERNS: RegExp[] = [
  // NAME=value, including `export NAME=value` and `FOO=1 NAME=value cmd`
  new RegExp(
    `(?:^|[\\s;&|(])${SECRET_NAME}=${NOT_A_REFERENCE}["']?[^\\s"']`,
    'i'
  ),
  // fish: set -gx NAME value
  new RegExp(
    `\\bset\\s+(?:-\\w+\\s+)*${SECRET_NAME}\\s+${NOT_A_REFERENCE}["']?[^\\s"']`,
    'i'
  ),
  // --password value, --token=value, ...
  new RegExp(
    `--(?:password|passwd|token|secret|api-?key|access-?key|secret-?key|client-secret|auth-token)(?:=|\\s+)${NOT_A_REFERENCE}["']?[^\\s"'-]`,
    'i'
  ),
  // Authorization: Bearer <token>, Authorization: Basic <credentials>
  new RegExp(
    `authorization:\\s*(?:bearer|basic|token)?\\s*${NOT_A_REFERENCE}[A-Za-z0-9._~+/=-]{8,}`,
    'i'
  ),
  // https://user:password@host
  new RegExp(`://[^\\s/:@]+:${NOT_A_REFERENCE}[^\\s/@]+@`),
  // curl -u user:password
  new RegExp(
    `\\bcurl\\b[^|;&]*\\s(?:-u|--user)\\s+["']?[^\\s:"']+:${NOT_A_REFERENCE}[^\\s"']`
  ),
  // sshpass -p password
  new RegExp(`\\bsshpass\\s+-p\\s*${NOT_A_REFERENCE}["']?\\S`),
  // Well-known token formats
  /\bgh[pousr]_[A-Za-z0-9]{20,}/,
  /\bgithub_pat_[A-Za-z0-9_]{20,}/,
  /\bglpat-[A-Za-z0-9_-]{16,}/,
  /\bxox[abposr]-[A-Za-z0-9-]{10,}/,
  /\bAKIA[0-9A-Z]{16}\b/,
  /\bsk-[A-Za-z0-9_-]{20,}/,
  /\bAIza[0-9A-Za-z_-]{30,}/,
  /\beyJ[A-Za-z0-9_-]{8,}\.eyJ[A-Za-z0-9_-]{8,}/,
  /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
];

/**
 * Heuristic check for a command that embeds a literal secret, such as
 * `export API_KEY=abc123` or `curl -H "Authorization: Bearer <token>"`.
 * Errs towards flagging: a false positive only hides a command from the
 * history import.
 */
export function looksLikeSecret(command: string): boolean {
  return SECRET_PATTERNS.some((pattern) => pattern.test(command));
}
