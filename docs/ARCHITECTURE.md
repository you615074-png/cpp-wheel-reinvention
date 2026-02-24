# System Architecture

## High-Level Design
The system follows a remote-execution model where the frontend acts as a thin client for a powerful, sandboxed backend.

```mermaid
graph TD
    User[User / Browser] <-->|WebSocket (JSON Events)| API[Go Backend API]
    API <-->|Docker SDK| Container[Docker Sandbox]
    Container <-->|GDB/MI + Stdout| Runner[C++ Runner]
```

### Components
1.  **Frontend (React + Vite)**
    - **Monaco Editor**: Handles user input.
    - **Visualization Engine (D3.js)**: Renders the "Red-Black Tree" or "Memory Layout" based on data received from the backend.
    - **Store (Zustand/Redux)**: Manages the state frame-by-frame (Time Travel Debugging).

2.  **Backend (Node.js)**
    - **WebSocket Handler**: Upgrade HTTP requests to persistent connections (`ws` library).
    - **Sandbox Manager**: Spins up ephemeral Docker containers for each user session (`dockerode`).
    - **Security Enforcer**: Limits resources (CPU/RAM) and execution time.

3.  **Data Capture Layer (The "Magic")**
    How do we get JSON from C++?
    *   **Method A: Instrumentation (High-Level)**
        We provide a custom header `viz_allocator.hpp` or `viz_vector.hpp`. When the user calls `server_vector.push_back(10)`, the wrapped class prints a strict JSON event to stdout: `{"event": "push_back", "value": 10, "address": "0x..."}`. The Go backend parses this stream.
    *   **Method B: GDB/MI (Low-Level)**
        For "Under the Hood" modules (Stack/Heap, Pointers), the Go backend wraps GDB. It sends GDB/MI commands (`-stack-list-variables`, `-data-evaluate-expression`) and converts the output to JSON.

## Communication Protocol
We use a lightweight JSON Event Stream over WebSocket.

**Client -> Server**
```json
{
  "type": "run",
  "payload": {
    "code": "...",
    "mode": "instrumented" // or "debug"
  }
}
```

**Server -> Client**
```json
// Standard Output
{ "type": "stdout", "payload": "Hello World\n" }

// Visualization Event (from Instrumentation)
{ 
  "type": "viz_event", 
  "payload": {
    "structure": "vector",
    "operation": "resize",
    "old_capacity": 4,
    "new_capacity": 8
  }
}

// Memory Snapshot (from GDB)
{
  "type": "memory_snapshot",
  "payload": {
    "stack": [ ... ],
    "heap": [ ... ]
  }
}
```
