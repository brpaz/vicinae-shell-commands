import { describe, expect, it } from 'vitest';
import { looksLikeSecret } from './secrets';

describe('looksLikeSecret', () => {
  it.each([
    'export API_KEY=abc123',
    'export GITHUB_TOKEN="ghp_placeholder"',
    'DB_PASSWORD=hunter2 ./run.sh',
    'FOO=1 my_secret=abc cmd',
    "export AWS_SECRET_ACCESS_KEY='wJalrXUtnFEMI'",
    'set -gx API_TOKEN abc123',
    'docker login --username me --password hunter2',
    'gh auth login --token=abc123',
    'mytool --api-key abc123 run',
    'curl -H "Authorization: Bearer abcdef123456" https://api.example.com',
    "curl -H 'Authorization: Basic dXNlcjpwYXNz' https://example.com",
    'git clone https://user:s3cret@github.com/org/repo.git',
    'curl -u admin:s3cret https://example.com',
    'curl -s --user admin:s3cret https://example.com',
    'sshpass -p hunter2 ssh me@host',
    'echo ghp_abcdefghijklmnopqrstuvwxyz0123456789',
    'aws configure set aws_access_key_id AKIAABCDEFGHIJKLMNOP',
    'export OPENAI_KEY=sk-abcdefghijklmnopqrstuvwxyz',
    'echo eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.sig',
    'echo "-----BEGIN RSA PRIVATE KEY-----" > key.pem',
  ])('flags %s', (command) => {
    expect(looksLikeSecret(command)).toBe(true);
  });

  it.each([
    'git status --short',
    'export PATH="$HOME/bin:$PATH"',
    'export EDITOR=vim',
    'export API_KEY=$(pass show api/key)',
    'export API_KEY="$OTHER_KEY"',
    'export API_KEY=',
    'export API_KEY=""',
    'read -rs API_TOKEN && export API_TOKEN',
    'echo $GITHUB_TOKEN | docker login ghcr.io -u me --password-stdin',
    'curl -H "Authorization: Bearer $TOKEN" https://api.example.com',
    'curl -u admin:$PASS https://example.com',
    'git clone https://github.com/org/repo.git',
    'git clone git@github.com:org/repo.git',
    'ssh-keygen -f ~/.ssh/id_ed25519',
    'ssh -i ~/.ssh/id_rsa me@host',
    'mytool --private-key ~/.ssh/id_rsa',
    'echo $SSH_AUTH_SOCK',
    'docker run -p 8080:80 nginx',
    'mysql -u root -p',
    'set -gx EDITOR vim',
  ])('does not flag %s', (command) => {
    expect(looksLikeSecret(command)).toBe(false);
  });
});
