# NUR FÜR DIE LOKALE ENTWICKLUNG (docker-compose.dev.yml, Profil "android").
# Baut den Android-Dev-Build der App, installiert ihn im Emulator-Container
# und leitet Metro, API und Speicher in den Emulator weiter. Kein Build für Stores.

FROM node:22-bookworm

ENV DEBIAN_FRONTEND=noninteractive
RUN apt-get update \
 && apt-get install -y --no-install-recommends \
      openjdk-17-jdk-headless unzip socat rsync imagemagick fonts-dejavu-core ca-certificates curl \
 && rm -rf /var/lib/apt/lists/*

ENV ANDROID_HOME=/opt/android-sdk \
    ANDROID_SDK_ROOT=/opt/android-sdk
ENV PATH=${PATH}:${ANDROID_HOME}/cmdline-tools/latest/bin:${ANDROID_HOME}/platform-tools

ARG CMDLINE_TOOLS_VERSION=13114758
RUN mkdir -p ${ANDROID_HOME}/cmdline-tools \
 && curl -fsSL -o /tmp/clt.zip "https://dl.google.com/android/repository/commandlinetools-linux-${CMDLINE_TOOLS_VERSION}_latest.zip" \
 && unzip -q /tmp/clt.zip -d ${ANDROID_HOME}/cmdline-tools \
 && mv ${ANDROID_HOME}/cmdline-tools/cmdline-tools ${ANDROID_HOME}/cmdline-tools/latest \
 && rm /tmp/clt.zip

# Mit dem Bauen dieses Images werden die Lizenzen des Android SDK akzeptiert.
# Versionen passend zu React Native 0.81 (react-native/gradle/libs.versions.toml)
RUN yes | sdkmanager --licenses > /dev/null \
 && sdkmanager "platform-tools" "platforms;android-36" "build-tools;36.0.0" \
      "ndk;27.1.12297006" "cmake;3.22.1" > /dev/null

ENV EXPO_NO_TELEMETRY=1 \
    CI=1 \
    GRADLE_USER_HOME=/root/.gradle

COPY android-dev.sh /usr/local/bin/android-dev
RUN chmod +x /usr/local/bin/android-dev

WORKDIR /build
CMD ["android-dev"]
