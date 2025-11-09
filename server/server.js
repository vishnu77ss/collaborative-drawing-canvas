// server/server.js

const express = require("express");
const http = require("http");
const WebSocket = require("ws");
const path = require("path");

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

app.use(express.static(path.join(__dirname, "..", "client")));

// --- Global State for History and Users ---
const clients = [];
let userIdCounter = 1;
const activeUsers = new Map();

// Stores the complete drawing history (list of full strokes)
const drawingHistory = [];
// Stores strokes that have been undone (for Redo functionality) (Step 9.1)
const redoStack = [];
// Stores segments temporarily until a STROKE_END message is received
const tempStrokes = new Map();

// Helper function to broadcast a message to all clients
function broadcast(message, sender = null) {
  const jsonMessage = JSON.stringify(message);
  clients.forEach((client) => {
    if (client !== sender && client.readyState === WebSocket.OPEN) {
      client.send(jsonMessage);
    }
  });
}

// Simple random color generator
function getRandomColor() {
  const letters = "0123456789ABCDEF";
  let color = "#";
  for (let i = 0; i < 6; i++) {
    color += letters[Math.floor(Math.random() * 16)];
  }
  return color;
}

// --- WebSocket Connection Handling ---

wss.on("connection", function connection(ws) {
  // 1. Assign unique ID and properties
  ws.id = userIdCounter++;
  ws.color = getRandomColor();
  clients.push(ws); // 2. Send the current drawing history to the new client for initial load
  ws.send(JSON.stringify({ type: "HISTORY_UPDATE", data: drawingHistory })); // 3. Broadcast the new user's arrival

  broadcast({ type: "USER_JOIN", data: { id: ws.id, color: ws.color } }, ws); // 4. Send the list of existing users

  const userList = Array.from(activeUsers.values());
  ws.send(JSON.stringify({ type: "USER_LIST", data: userList }));

  activeUsers.set(ws.id, { id: ws.id, color: ws.color });
  console.log(`Client ${ws.id} connected. Total: ${clients.length}`); // When the server receives a message from ANY client

  ws.on("message", function incoming(message) {
    const messageString = message.toString();

    try {
      const parsedMessage = JSON.parse(messageString);
      const data = parsedMessage.data;

      if (parsedMessage.type === "STROKE") {
        // STROKE: An individual line segment for real-time display
        if (!tempStrokes.has(ws.id)) {
          tempStrokes.set(ws.id, {
            userId: ws.id,
            color: ws.color,
            width: data.width,
            segments: [],
          });
        }
        tempStrokes.get(ws.id).segments.push(data);
        parsedMessage.data.userId = ws.id;
        parsedMessage.data.color = ws.color;
        broadcast(parsedMessage, ws);
      } else if (parsedMessage.type === "STROKE_END") {
        // STROKE_END: Mouse button lifted, complete stroke saved
        if (tempStrokes.has(ws.id)) {
          const completeStroke = tempStrokes.get(ws.id);
          drawingHistory.push(completeStroke);
          tempStrokes.delete(ws.id);
          redoStack.length = 0; // Clear redo stack on new stroke (Step 9.1)
          console.log(
            `User ${ws.id} finished a stroke. Total strokes: ${drawingHistory.length}`
          );
        }
      } else if (parsedMessage.type === "UNDO") {
        // UNDO: Global undo request
        if (drawingHistory.length > 0) {
          const undoneStroke = drawingHistory.pop();
          redoStack.push(undoneStroke); // Move to redo stack (Step 9.1)
          console.log(
            `User ${ws.id} performed global UNDO. New total: ${drawingHistory.length}`
          );
          broadcast({ type: "HISTORY_UPDATE", data: drawingHistory });
        }
      } else if (parsedMessage.type === "REDO") {
        // REDO: Global redo request (Step 9.1)
        if (redoStack.length > 0) {
          const redoneStroke = redoStack.pop(); // Move from redo stack
          drawingHistory.push(redoneStroke);
          console.log(
            `User ${ws.id} performed global REDO. New total: ${drawingHistory.length}`
          );
          broadcast({ type: "HISTORY_UPDATE", data: drawingHistory });
        }
      } else if (parsedMessage.type === "CURSOR") {
        // CURSOR: Cursor movement updates
        parsedMessage.data.userId = ws.id;
        parsedMessage.data.color = ws.color;
        broadcast(parsedMessage, ws);
      }
    } catch (e) {
      console.error("Error parsing incoming message:", e);
    }
  }); // When a client disconnects

  ws.on("close", () => {
    const index = clients.indexOf(ws);
    if (index > -1) {
      clients.splice(index, 1);
    }
    activeUsers.delete(ws.id); // Broadcast the user leaving

    broadcast({ type: "USER_LEAVE", data: { id: ws.id } });
    console.log(`Client ${ws.id} disconnected. Total: ${clients.length}`);
  });

  ws.on("error", (error) => {
    console.error("WebSocket Error:", error);
  });
});

// --- Start the Server ---
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
  console.log(`WebSocket server is active.`);
});
