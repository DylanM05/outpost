# Outpost releases

[Forgejo Actions](../.forgejo/workflows/ci-cd.yml) verifies trusted branch pushes and manual runs on the shared Docker runner. The commit status for merging into `main` is **Outpost CI/CD / Verify release (push)**. Branch protection requires this check and an up-to-date branch for merges, including admin merges. Direct pushes remain enabled and go through verification before deployment. Only grant write access to people trusted to run Docker on the host. To check a fork, review the changes first, then push the reviewed commit to a branch in this repository.

## Full verification

- Workflow and shell syntax, simulated rollout and rollback, Gitleaks on the committed tree and new history, and high or critical npm advisories.
- A locked dependency install, freshly built or cached relay snapshot, TypeScript checks and Vite build. The runner also builds the native download tests with Go, C, Python, Tk, pygame and the data libraries.
- Validation of the existing Compose project and port binding. Branch runs inspect the deployment target without replacing the service.
- Trivy on the production image for fixable high and critical vulnerabilities. Every built file must match the copy in the test image. An isolated nginx container must serve the entry point, language runtimes and relay snapshot with the expected content types.
- Headless Chromium tests the isolated nginx preview at four widths before the longer suites start. Playwright runs up to four tests at once in fresh browser profiles and exercises setup, navigation, focus return, search and locked missions. A five-minute timeout bounds this step. Verified image reuse skips browser tests along with the other suites.
- Two separately timed test steps cover the game and native downloads (15 minutes), then the relay machine and all terminal missions (90 minutes). These are limits, not expected durations. A test that never ran fails the run. Only the first step needs a desktop display. It checks that Tk can open a window within 30 seconds.
- The relay step runs several emulated machines, one for each core except one, with 1 GB of free memory each and at most 12. The first log line says how many. Set `OUTPOST_RELAY_MACHINES` in the test container to choose a number. Each machine takes the next test from a shared list, and the run fails unless every test passed on exactly one machine. Machines that share a computer run slower, so their time limits are four times the ones learners get. The log names each test as it finishes, lists tests that have run for over 30 seconds, and stops at the first failure. Test containers get half the usual CPU weight so the live site goes first. A newer push can supersede branch verification. Main deployments always run to completion.

## Automatic rollout

Only a push to `main` can deploy. After the full suite passes on a branch, the runner retains the production image locally. It keeps the five newest verification tags under `outpost-verified`. Each records the Forgejo run ID, Git tree and immutable Docker image ID. Normal cleanup removes temporary tags and test images.

A `main` run can skip rebuilding and replaying the test suites when all of these checks pass.

- The verified tag still points at the recorded Docker image ID.
- The image’s source commit is available locally. Its Git tree, the recorded tree and the complete tree of `main` match, including tests, workflow files and file modes. The merge commit itself can have a different SHA.
- Forgejo reports that the original run of `ci-cd.yml` succeeded for that source commit on a branch push.

Any missing proof, including an unavailable Forgejo API, sends the run through full verification. Conflict resolutions that change the files also trigger full verification. A manual dispatch always builds and tests without deploying.

Even on a match, the runner repeats the workflow, dependency, secret and image scans, validates the Compose target, and runs the isolated HTTP checks. The original image keeps its source revision label. The deployment log records both the source and the merged SHA. The runner checks the remote branch tip against the merged SHA just before rollout. A stale run leaves the service alone. A Docker lock prevents overlapping replacements.

The runner must use the Docker daemon that hosts exactly one running Compose service named `outpost`, with one mapping from host port `8221` to container port `80`. A service reachable at `127.0.0.1:8221` can be bound to loopback, all IPv4 interfaces, or Docker’s default interfaces. The rollout preserves the existing choice and Compose project name with [compose.yaml](../compose.yaml) and the [production override](production.yaml). Keep other deployment settings in those files. No server checkout, SSH key, image registry or environment file is needed. A new host needs an initial `OUTPOST_BIND=127.0.0.1:8221 docker compose up -d --build` on that host.

The previous image is tagged `outpost:previous`. Compose recreates just the game using the tested image tagged `outpost:main`. A brief interruption is possible. The job verifies the live image ID, compares the published IPv4 and IPv6 addresses before and after replacement, and runs the HTTP checks again. Any mismatch or health check failure triggers rollback and a failed job. Players get the update on the next page load at the same address. Open sessions are never forcibly reloaded.

## Recovery

For a bad release that passed health checks, revert the change through a PR. For an immediate rollback on the Docker host, use the existing Compose project and published binding from the deployment. Run these commands in a checkout with the production override, replacing the example project name and copying the exact `OUTPOST_BIND` value from the job log (`8221`, `0.0.0.0:8221` or `127.0.0.1:8221`).

```sh
export OUTPOST_BIND=127.0.0.1:8221
export OUTPOST_IMAGE=outpost:previous
docker compose -p example -f compose.yaml -f deploy/production.yaml \
  up -d --no-deps --no-build --pull never --wait --wait-timeout 90 outpost
```

If a cancelled job leaves the lock behind, confirm in Forgejo that no rollout is active and inspect the running container before removing only the stopped `outpost-deploy-lock` container. Rerun the original main push to retry delivery. A manual workflow dispatch only verifies.
