import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const repositoryRoot = path.resolve(scriptDirectory, '..');
const workflowPath = path.join(repositoryRoot, '.github', 'workflows', 'release-please.yml');
const workflow = readFileSync(workflowPath, 'utf8');
const agentsInstructions = readFileSync(path.join(repositoryRoot, 'AGENTS.md'), 'utf8');
const releaseSkill = readFileSync(
  path.join(repositoryRoot, '.agents', 'skills', 'release', 'SKILL.md'),
  'utf8',
);
const releaseSkillMetadata = readFileSync(
  path.join(repositoryRoot, '.agents', 'skills', 'release', 'agents', 'openai.yaml'),
  'utf8',
);
const releaseWorkflow = readFileSync(
  path.join(repositoryRoot, 'docs', 'workflows', 'release-workflow.md'),
  'utf8',
);
const releaseDocumentation = readFileSync(
  path.join(repositoryRoot, 'docs', 'deployment', 'release.md'),
  'utf8',
);
const releasePleaseConfig = readFileSync(
  path.join(repositoryRoot, 'release-please-config.json'),
  'utf8',
);

function fail(message) {
  throw new Error(`Release workflow policy check failed: ${message}`);
}

function requireText(source, expected, scope) {
  if (!source.includes(expected)) {
    fail(`${scope} must contain ${JSON.stringify(expected)}.`);
  }
}

function jobSource(jobName, nextJobName) {
  const startMarker = `  ${jobName}:`;
  const start = workflow.indexOf(startMarker);

  if (start === -1) {
    fail(`workflow must define the ${jobName} job.`);
  }

  const end = nextJobName === undefined ? workflow.length : workflow.indexOf(`  ${nextJobName}:`);

  if (end === -1 || end <= start) {
    fail(`workflow job order is invalid after ${jobName}.`);
  }

  return workflow.slice(start, end);
}

requireText(workflow, '  workflow_dispatch:', 'workflow triggers');
requireText(workflow, '  push:', 'workflow triggers');
requireText(workflow, '  pull_request:', 'workflow triggers');
if (workflow.includes('\n  pull_request_target:')) {
  fail('workflow must not trigger on pull_request_target.');
}
requireText(workflow, '      - closed', 'pull request trigger');
requireText(workflow, '      - opened', 'pull request trigger');
requireText(workflow, '      - synchronize', 'pull request trigger');
requireText(workflow, 'permissions: {}', 'default workflow permissions');
requireText(
  workflow,
  '${{ github.event.pull_request.number || github.ref }}',
  'workflow concurrency',
);

const ordinaryPullRequestJob = jobSource('allow-ordinary-pull-request', 'prepare-release-pr');
requireText(
  ordinaryPullRequestJob,
  "github.event_name == 'pull_request'",
  'allow-ordinary-pull-request same-repository event',
);
requireText(
  ordinaryPullRequestJob,
  'github.event.pull_request.head.repo.full_name == github.repository',
  'allow-ordinary-pull-request same-repository restriction',
);
requireText(
  ordinaryPullRequestJob,
  "github.event.pull_request.head.ref != 'release-please--branches--main--components--nestra'",
  'allow-ordinary-pull-request branch restriction',
);
requireText(ordinaryPullRequestJob, 'statuses: write', 'allow-ordinary-pull-request permissions');
requireText(
  ordinaryPullRequestJob,
  'STATUS_SHA: ${{ github.event.pull_request.head.sha }}',
  'allow-ordinary-pull-request exact head status',
);
if (ordinaryPullRequestJob.includes('actions/checkout')) {
  fail('allow-ordinary-pull-request must not check out pull-request code');
}
requireText(releasePleaseConfig, '"always-update": true', 'Release Please candidate refresh');

const prepareJob = jobSource('prepare-release-pr', 'invalidate-stale-release-pr');
requireText(prepareJob, "if: github.event_name == 'workflow_dispatch'", 'prepare-release-pr');
requireText(prepareJob, 'skip-github-release: true', 'prepare-release-pr');
requireText(prepareJob, 'target-branch: main', 'prepare-release-pr');
requireText(prepareJob, 'refs/heads/${TARGET_BRANCH}', 'prepare-release-pr');
requireText(prepareJob, 'issues: write', 'prepare-release-pr permissions');
requireText(
  prepareJob,
  'node scripts/promote-release-notes.mjs',
  'prepare-release-pr curated-note promotion',
);
requireText(
  prepareJob,
  '--candidate-version="${release_version}"',
  'prepare-release-pr curated-note validation',
);
requireText(
  prepareJob,
  '--baseline-ref="${MAIN_SHA}"',
  'prepare-release-pr released-history validation',
);

const invalidationJob = jobSource('invalidate-stale-release-pr', 'finalize-release');
requireText(invalidationJob, "if: github.event_name == 'push'", 'invalidate-stale-release-pr');
requireText(
  workflow,
  'RELEASE_CANDIDATE_STATUS: release-candidate/current-main',
  'workflow environment',
);

if (invalidationJob.includes('googleapis/release-please-action')) {
  fail('push-triggered invalidation must not run Release Please.');
}

const finalizationJob = jobSource('finalize-release');
for (const identityRequirement of [
  'github.event.pull_request.merged == true',
  "github.event.pull_request.base.ref == 'main'",
  "github.event.pull_request.head.ref == 'release-please--branches--main--components--nestra'",
  "github.event.pull_request.user.login == 'github-actions[bot]'",
  "contains(github.event.pull_request.labels.*.name, 'autorelease: pending')",
  'checks: read',
  '.name == "Quality gate" or .name == "API persistence"',
  'skip-github-pull-request: true',
  'EXPECTED_RELEASE_SHA: ${{ github.event.pull_request.merge_commit_sha }}',
]) {
  requireText(finalizationJob, identityRequirement, 'finalize-release');
}

for (const instructionRequirement of [
  '### Autonomous release workflow',
  "the first non-empty line of the user's current message is exactly `/release`",
  'Treat either form as authorization for the complete scoped release lifecycle',
  'docs/workflows/release-workflow.md',
  '.agents/skills/release/',
  "### Energia What's new workflow",
  "the first non-empty line of the user's current message is exactly `/energia-whats-new`",
  'docs/workflows/whats-new-workflow.md',
  '.agents/skills/energia-whats-new/',
]) {
  requireText(agentsInstructions, instructionRequirement, 'AGENTS.md release policy');
}

const whatsNewSkill = readFileSync(
  path.join(repositoryRoot, '.agents', 'skills', 'energia-whats-new', 'SKILL.md'),
  'utf8',
);
const whatsNewWorkflow = readFileSync(
  path.join(repositoryRoot, 'docs', 'workflows', 'whats-new-workflow.md'),
  'utf8',
);

requireText(whatsNewSkill, 'name: energia-whats-new', 'energia-whats-new skill frontmatter');
requireText(
  whatsNewSkill,
  'Read `docs/workflows/whats-new-workflow.md`',
  'energia-whats-new skill delegation',
);
requireText(
  releaseSkill,
  'docs/workflows/whats-new-workflow.md',
  'release skill whats-new delegation',
);
requireText(
  releaseWorkflow,
  'docs/workflows/whats-new-workflow.md',
  'release workflow whats-new delegation',
);
requireText(whatsNewWorkflow, 'pnpm check:release-notes-style', 'whats-new workflow style check');

requireText(releaseSkill, 'name: release', 'release skill frontmatter');
requireText(
  releaseSkill,
  'only after an explicit `/release` command',
  'release skill invocation policy',
);
requireText(releaseSkill, 'Read `docs/workflows/release-workflow.md`', 'release skill delegation');
requireText(releaseSkillMetadata, 'allow_implicit_invocation: false', 'release skill metadata');

for (const workflowRequirement of [
  '## Invocation and authorization',
  '## 1. Reconstruct the release state',
  '**Nothing to release:**',
  '**Preparation in progress:**',
  '**Finalization in progress:**',
  '**Draft in progress:**',
  '**Already published:**',
  'release-please--branches--main--components--nestra',
  'release-candidate/current-main',
  '## 2. Curated release-note coverage gate (owner review)',
  'pnpm audit:release-notes-coverage -- --gate --json',
  'pnpm check:release-notes-style',
  '--waive-uncovered',
  '## 4. Review the candidate',
  '## 6. Validate updater assets',
  'Publish the exact validated draft release by its immutable release ID.',
  'confirmation: the explicit `/release` invocation already authorized this step.',
  'Never convert uncertainty into a second release.',
]) {
  requireText(releaseWorkflow, workflowRequirement, 'autonomous release workflow');
}

for (const documentationRequirement of [
  'invoke `/release` in Cursor Agent Chat or',
  'select `$release` in Codex',
  'A repeated `/release` resumes the same release or completes as',
  'a no-op',
  'does not require a separate manual test of the generated Release Please pull',
]) {
  requireText(releaseDocumentation, documentationRequirement, 'release documentation');
}

process.stdout.write('Release workflow policy checks passed.\n');
