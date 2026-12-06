#!/usr/bin/env bash
# Builds the app with Clickable, which itself runs in a Docker container, so
# only Docker is needed on the computer. Clickable starts its build containers
# through the computer's Docker; installing on the phone uses adb (USB) or
# ssh from inside the container.
#
#   ./build.sh                    build the click for 24.04-1.x
#                                 (build/24.04-1.x/aarch64-linux-gnu/app/)
#   ./build.sh all                build for every framework in FRAMEWORKS and
#                                 collect the clicks in dist/ (for the OpenStore)
#   ./build.sh phone              build, install on the phone (USB) and start it
#   ./build.sh phone --ssh <IP>   the same over the network (ssh as phablet)
#   ./build.sh <clickable args>   any other Clickable command, e.g. "logs",
#                                 "install", "launch", "clean"
#
# CLICKABLE_FRAMEWORK=ubuntu-touch-26.04-1.x ./build.sh phone  does the same
# for a phone with Ubuntu Touch 26.04.

set -euo pipefail

CLICKABLE_VERSION="8.10.0"
IMAGE="clickable-runner:${CLICKABLE_VERSION}"
PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
FRAMEWORKS=(ubuntu-touch-24.04-1.x ubuntu-touch-26.04-1.x)
# Frameworks the click review (click-reviewers-tools 0.84) does not know yet:
# built without the review, which would fail on the framework name alone.
UNREVIEWED=(ubuntu-touch-26.04-1.x)

die() {
    echo "build.sh: $*" >&2
    exit 1
}

check_docker() {
    command -v docker >/dev/null || die "Docker is not installed."
    docker info >/dev/null 2>&1 \
        || die "Docker is not running or you may not use it (sudo systemctl start docker;" \
               "sudo usermod -aG docker $USER, then log in again)."
}

# Clickable, adb and ssh in one image, built once and reused by every project.
build_image() {
    docker image inspect "$IMAGE" >/dev/null 2>&1 && return
    echo "build.sh: building $IMAGE (once)"
    docker build -t "$IMAGE" --build-arg CLICKABLE_VERSION="$CLICKABLE_VERSION" - <<'DOCKERFILE'
FROM docker:cli AS docker
FROM python:3.12-slim
ARG CLICKABLE_VERSION
RUN apt-get update \
    && apt-get install -y --no-install-recommends adb openssh-client git \
    && rm -rf /var/lib/apt/lists/*
COPY --from=docker /usr/local/bin/docker /usr/local/bin/docker
COPY --from=docker /usr/local/libexec/docker/cli-plugins /usr/local/libexec/docker/cli-plugins
RUN pip install --no-cache-dir "clickable-ut==${CLICKABLE_VERSION}"
DOCKERFILE
}

# Clickable mounts host paths into its build containers under the same path,
# so the project must have the same path in here as on the computer. The
# computer's user, home, ~/.ssh and ~/.android (the adb key the phone already
# trusts) are passed in, so files belong to you and ssh/adb work as outside.
run_clickable() {
    local socket="/var/run/docker.sock"
    [[ "${DOCKER_HOST:-}" == unix://* ]] && socket="${DOCKER_HOST#unix://}"
    [[ -S "$socket" ]] || die "Docker socket $socket not found."

    mkdir -p "$HOME/.clickable/docker-config" "$HOME/.android"
    local args=(
        --rm -i
        --network host
        --user "$(id -u):$(id -g)"
        --group-add "$(stat -c %g "$socket")"
        -v "$socket:/var/run/docker.sock"
        -v /etc/passwd:/etc/passwd:ro
        -v /etc/group:/etc/group:ro
        -v "$PROJECT_DIR:$PROJECT_DIR"
        -v "$HOME/.clickable:$HOME/.clickable"
        -v "$HOME/.android:$HOME/.android"
        -w "$PROJECT_DIR"
        -e HOME="$HOME"
        -e USER="$USER"
        # Docker's own settings and build cache need a writable directory; a
        # separate one, so credential helpers in ~/.docker, which the
        # container does not have, are not used.
        -e DOCKER_CONFIG="$HOME/.clickable/docker-config"
        # Clickable checks Docker through systemd, which the container lacks.
        -e CLICKABLE_SKIP_DOCKER_CHECKS=1
    )
    [[ -n "${CLICKABLE_FRAMEWORK:-}" ]] && args+=(-e CLICKABLE_FRAMEWORK="$CLICKABLE_FRAMEWORK")
    [[ -d "$HOME/.ssh" ]] && args+=(-v "$HOME/.ssh:$HOME/.ssh")
    # adb over USB: the phone's device node, with the rights you have outside.
    [[ -d /dev/bus/usb ]] && args+=(--privileged -v /dev/bus/usb:/dev/bus/usb)
    [[ -t 0 && -t 1 ]] && args+=(-t)

    docker run "${args[@]}" "$IMAGE" clickable "$@"
}

build_all() {
    rm -rf "$PROJECT_DIR/dist"
    mkdir -p "$PROJECT_DIR/dist"
    for framework in "${FRAMEWORKS[@]}"; do
        echo "build.sh: $framework"
        local review=()
        [[ " ${UNREVIEWED[*]} " == *" $framework "* ]] && review=(--skip-review)
        CLICKABLE_FRAMEWORK="$framework" run_clickable build "${review[@]}"
        cp "$PROJECT_DIR/build/${framework#ubuntu-touch-}"/aarch64-linux-gnu/app/*.click "$PROJECT_DIR/dist/"
    done
    (cd "$PROJECT_DIR/dist" && sha256sum *.click > SHA256SUMS && ls -l)
}

main() {
    [[ -n "${USER:-}" ]] || USER="$(id -un)"
    check_docker
    build_image
    if [[ "${1:-}" == "all" ]]; then
        build_all
        return
    fi
    if [[ $# -eq 0 ]]; then
        set -- build
    elif [[ "$1" == "phone" ]]; then
        shift
        set -- chain build install launch "$@"
    fi
    run_clickable "$@"
}

main "$@"
