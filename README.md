# C++ Wheel-Reinvention Workshop (C++ 造轮子工坊)

## Mission
Transforming dry "Source Code Analysis" into **Visualized Dynamic Demos** and **Interactive Coding**.
This platform teaches C++ by having users "reinvent" core components (STL containers, Smart Pointers, Memory Allocators) while visualizing the internal state in real-time.

## Technology Stack
- **Frontend**: React (Vite) + Monaco Editor (Code) + D3.js/Pixi.js (Visualization).
- **Backend**: Node.js (Express) for the API and Sandbox orchestration.
- **Sandbox**: Docker containers acting as ephemeral compilation & execution environments.
- **Languages**: C++20 (Teaching target), JavaScript (Frontend/Backend).

## Core Modules

### 1. STL Workshop
Re-implement standard containers to understand their mechanics.
- **Vector**: Visualize `capacity` vs `size`, dynamic resizing, and element moving.
- **LinkedList**: Visualize pointer manipulation and non-contiguous memory.
- **RBTree (Map/Set)**: Visualize tree rotation, color flipping, and rebalancing.
- **HashMap**: Visualize bucketing, collisions, and probing.

### 2. Memory & RAII
- **Smart Pointers**: Visualize `ref_count` updates, `shared_ptr` control blocks, and `weak_ptr` mechanics.
- **Memory Safety**: Visualize stack vs heap, deep vs shallow copy, and debug memory leaks (Valgrind integration).

### 3. Under the Hood
- **Object Layout**: Visualize vtables (virtual function tables) and memory alignment.
- **Move Semantics**: Comparison of Copy vs Move operations.
