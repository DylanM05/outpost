# check=skip=FromPlatformFlagConstDisallowed
# (The relay stage is 32-bit on purpose, whatever the build machine is.)

# Builds the game and serves it as static files. Learner code runs in each
# player's browser, so the server never executes it: Python runs in a worker,
# and the relay terminal is a small Linux machine emulated by v86.

# The relay terminal's Linux system. It's 32-bit Alpine because v86 emulates a
# 32-bit PC. `npm run vm` builds just these stages for local development.
FROM --platform=linux/386 docker.io/i386/alpine:3.24.4 AS relay-rootfs
# pyc installs the precompiled bytecode Alpine packages separately: the player
# can't write Python's cache under /usr/lib, so without it pytest would be
# compiled again on every run.
RUN apk add --no-cache \
      openrc alpine-base linux-virt linux-firmware-none \
      bash coreutils findutils grep sed diffutils file tree less nano mandoc \
      git curl jq python3 py3-pytest pyc sudo procps-ng \
      bash-doc coreutils-doc findutils-doc grep-doc sed-doc diffutils-doc file-doc tree-doc less-doc nano-doc mandoc-doc git-doc procps-ng-doc sudo-doc
# The player is "ranger". The game's check agent runs as root on the second
# serial port, out of the player's sight, and starts the player's login shell
# on the first.
RUN adduser -D -s /bin/bash -h /home/ranger ranger \
 && addgroup ranger wheel \
 && echo "ranger:outpost" | chpasswd \
 && passwd -l root \
 && echo '%wheel ALL=(ALL:ALL) ALL' > /etc/sudoers.d/wheel \
 && echo relay > /etc/hostname \
 && : > /etc/motd \
 && sed -i '/^tty[0-9]/d' /etc/inittab \
 && echo 'ttyS1::respawn:/usr/bin/python3 /usr/local/lib/outpost/agent.py' >> /etc/inittab
COPY vm/guest/ /
RUN chown -R ranger:ranger /home/ranger \
 && for s in devfs dmesg mdev hwdrivers; do rc-update add $s sysinit; done \
 && for s in modules sysctl hostname bootmisc; do rc-update add $s boot; done \
 && rc-update add killprocs shutdown \
 && mkinitfs -F "base virtio 9p" "$(cat /usr/share/kernel/virt/kernel.release)"
COPY vm/mktar.py /mktar.py
RUN python3 /mktar.py && rm /mktar.py

# Turns the filesystem into v86's format: an index of every file, plus each
# file's contents compressed and named by hash, fetched only when it's read.
FROM docker.io/alpine:3.24.4 AS relay-pack
RUN apk add --no-cache python3 py3-zstandard
COPY vm/tools/ /tools/
COPY --from=relay-rootfs /rootfs.tar /rootfs.tar
RUN mkdir -p /out/rootfs \
 && python3 /tools/fs2json.py --zstd --out /out/fs.json /rootfs.tar \
 && python3 /tools/check-fs.py /out/fs.json \
 && python3 /tools/copy-to-sha256.py --zstd /rootfs.tar /out/rootfs > /dev/null

FROM scratch AS relay-files
COPY --from=relay-pack /out/ /

FROM node:24-bookworm-slim AS dependencies
WORKDIR /app
COPY package.json package-lock.json ./
COPY scripts ./scripts
RUN npm ci --no-audit --no-fund

# Cache the expensive boot snapshot independently of lessons and UI changes.
FROM dependencies AS relay-state
COPY vm/ vm/
# Boot the relay machine once and save it, so players start at a ready shell.
COPY --from=relay-files / public/vm/
# OUTPOST_VM_TIMEOUT: seconds to wait for the boot. OUTPOST_VM_DEBUG=1 prints
# the kernel's boot messages and stops without saving (build with
# --progress=plain to see them).
ARG OUTPOST_VM_TIMEOUT=600
ARG OUTPOST_VM_DEBUG=
RUN OUTPOST_VM_TIMEOUT=$OUTPOST_VM_TIMEOUT OUTPOST_VM_DEBUG=$OUTPOST_VM_DEBUG node vm/build-state.mjs

FROM relay-state AS build
COPY . .
RUN npm run build

# CI also exercises the downloadable programs. None of these test tools
# end up in the nginx image.
FROM golang:1.25-bookworm AS go-tools
FROM node:24-bookworm-slim AS test-tools
RUN apt-get update && apt-get install -y --no-install-recommends \
      ca-certificates gcc libc6-dev python3-venv python3-tk xvfb libgl1 libglib2.0-0 \
 && rm -rf /var/lib/apt/lists/* \
 && python3 -m venv /opt/desktop \
 && /opt/desktop/bin/pip install --no-cache-dir --only-binary=:all: \
      pygame-ce==2.5.7 pandas==3.0.2 pyarrow==22.0.0 polars==1.33.1
# The locked Playwright package selects its matching headless browser.
# Keep the download cached across changes to lessons and game code.
COPY --from=dependencies /app/node_modules/playwright-core /opt/playwright-core
RUN node /opt/playwright-core/cli.js install --with-deps --only-shell chromium \
 && rm -rf /var/lib/apt/lists/* /opt/playwright-core
COPY --from=go-tools /usr/local/go /usr/local/go
ENV PATH="/usr/local/go/bin:${PATH}" \
    OUTPOST_TK_PYTHON=/opt/desktop/bin/python \
    OUTPOST_PYGAME_PYTHON=/opt/desktop/bin/python \
    OUTPOST_DATA_PYTHON=/opt/desktop/bin/python
WORKDIR /app
COPY --from=build /app/ /app/
CMD ["bash", ".forgejo/scripts/test.sh", "core"]

FROM nginx:alpine AS production
RUN apk upgrade --no-cache
COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
