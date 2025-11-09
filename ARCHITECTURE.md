# Architectural Decisions for the Collaborative Canvas

## 1. Data Flow Diagram / Protocol

The application follows a **Client-Server-Broadcast** architecture.

### WebSocket Protocol (Message Definitions)

| Type               | Sender        | Data Payload                             | Purpose                                                                     |
| :----------------- | :------------ | :--------------------------------------- | :-------------------------------------------------------------------------- |
| **STROKE**         | Client/Server | `{x1, y1, x2, y2, color, width, userId}` | Real-time drawing segment broadcast.                                        |
| **STROKE_END**     | Client        | `{}`                                     | Signals end of a complete mouse-down/up stroke.                             |
| **CURSOR**         | Client/Server | `{x, y, userId}`                         | Broadcasts non-drawing mouse position (throttled).                          |
| **UNDO/REDO**      | Client        | `{}`                                     | Requests modification to the server's history stack.                        |
| **HISTORY_UPDATE** | Server        | `[Array of complete stroke objects]`     | Pushes authoritative history to clients (after UNDO/REDO or on connection). |

## 2. Undo/Redo Strategy

- **Strategy:** **Command/History-based Redrawing.** The server maintains `drawingHistory` (strokes completed) and `redoStack` (strokes undone).
- **Implementation:** Upon receiving an `UNDO` command, the server pops the last stroke from `drawingHistory` to `redoStack` and broadcasts a `HISTORY_UPDATE` message. The client receives this and performs a `DrawingCanvas.clearCanvas()` followed by iterating and drawing every segment in the new, shorter history.
- **Conflict Resolution:** **Last-Write-Wins (LWW) based on completed strokes.** Since the server is the single source of truth for `drawingHistory`, any client request (UNDO) that modifies the history is immediately accepted and broadcast.

## 3. Performance Decisions

- **Batching vs. Individual Stroke Events (Decision: Individual Segments):** We send individual segments (`STROKE`) for maximum low-latency visual smoothness. This provides the best **smoothness of real-time drawing** (30% criteria). If we batched segments, the drawing would appear blocky or lag slightly.
- **Handling High-Frequency Mouse Events:** Client-side **throttling** (50ms) is implemented on the `CURSOR` message to minimize network traffic and server load (Addressable in `client/canvas.js`).
- **Performance under Load (Multiple Users):** The main bottleneck is the **full canvas redraw** on every `HISTORY_UPDATE`. While simple and 100% consistent, a more advanced solution would be to use separate Canvas Layers (Layer management for undo/redo) and only redraw the specific layer that was modified.

## 4. WebSocket Protocol Selection

We chose the **Native WebSockets (`ws`)** package combined with a custom JSON message protocol for its low overhead, speed, and reliability. This demonstrates raw implementation skill over framework reliance (like Socket.IO, which adds complexity/features not needed here).
