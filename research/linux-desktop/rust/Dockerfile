FROM debian:trixie-slim
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential ca-certificates curl pkg-config clang \
    libwayland-dev libxkbcommon-dev libegl-dev libgbm-dev libdrm-dev libudev-dev libinput-dev libseat-dev \
    cage foot fonts-dejavu-core grim wlr-randr procps xkb-data libegl1 libgles2 libgl1-mesa-dri \
  && rm -rf /var/lib/apt/lists/*
RUN mkdir -m 700 /run/desk
ENV XDG_RUNTIME_DIR=/run/desk LC_ALL=C.UTF-8
RUN curl -sSf https://sh.rustup.rs | sh -s -- -y --profile minimal --component clippy --component rustfmt
ENV PATH=/root/.cargo/bin:$PATH CARGO_TARGET_DIR=/target
