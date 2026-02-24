# Base image
FROM ubuntu:24.04

# Avoid interactive prompts
ENV DEBIAN_FRONTEND=noninteractive

# Install Toolchain
# build-essential: gcc, g++, make
# cmake: build system
# gdb: debugger (for stack/heap analysis)
# valgrind: memory leak detector
# binutils: objdump (for assembly view)
# curl/wget: utils
RUN apt-get update && apt-get install -y \
    build-essential \
    cmake \
    gdb \
    valgrind \
    binutils \
    curl \
    && rm -rf /var/lib/apt/lists/*

# Create a non-root user for execution
RUN useradd -m -s /bin/bash sandbox_user

# Working directory
WORKDIR /app
RUN chown -R sandbox_user:sandbox_user /app

# Switch to non-root for default execution (can be overridden by Go backend if needed, 
# but safer to default to low priv)
USER sandbox_user

# Default command (overridden by the sandbox manager)
CMD ["/bin/bash"]
