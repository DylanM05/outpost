# Outpost releases

[Forgejo Actions](../.forgejo/workflows/ci-cd.yml) verifies trusted branch pushes and manual runs on the shared Docker runner. The commit status for merging into `main` is **Outpost CI/CD / Verify release (push)**. Branch protection requires this check and an up-to-date branch for merges, including admin merges. Direct pushes remain enabled and go through verification before deployment. Only grant write access to people trusted to run Docker on the host. To check a fork, review the changes first, then push the reviewed commit to a branch in this repository.

## What a passing check covers

- Workflow and shell syntax, simulated rollout and rollback, Gitleaks on the committed tree and new history, and high or critical npm advisories.
- A locked dependency install, freshly built or cached relay snapshot, TypeScript checks and Vite build. The runner also builds the native download tests with Go, C, Python, Tk, pygame and the data libraries.
- Validation of the existing Compose project and port binding. Branch runs inspect the deployment target without replacing the service.
- Trivy on the production image for fixable high and critical vulnerabilities. Every built file must match the copy in the test image. An isolated nginx container must serve the entry point, language runtimes and relay snapshot with the expected content types.
- Three separately timed test steps cover the game and native downloads (15 minutes), relay machine (5 minutes), and all terminal missions (60 minutes). These are limits, not expected durations. Skipped tests fail the run. Only the first step needs a desktop display. It checks that Tk can open a window within 30 seconds.
- The two relay steps run serially to avoid competing for emulator time. The log names each test as it starts, reports elapsed time every 30 seconds during long cases, and stops at the first failure. A newer push can supersede branch verification. Main deployments always run to completion.

## Automatic rollout

Only a push to `main` can deploy. A merge starts a new build for the merged commit. After verification the runner checks the remote branch tip again. A stale run leaves the service alone. A Docker lock prevents overlapping replacements.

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
