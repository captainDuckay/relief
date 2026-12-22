FROM debian:trixie
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential ca-certificates curl unzip pkg-config clang libwlroots-0.18-dev wayland-protocols libwayland-bin libxkbcommon-dev \
    foot fonts-dejavu-core grim curl ca-certificates xkb-data procps libdrm-dev \
  && rm -rf /var/lib/apt/lists/*
ENV XDG_RUNTIME_DIR=/run/desk LC_ALL=C.UTF-8 TZ=Europe/Copenhagen
RUN mkdir -m 700 /run/desk
