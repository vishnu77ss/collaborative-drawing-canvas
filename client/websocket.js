// client/websocket.js

const WS_URL = `ws://localhost:3000`; // Must match the server port
const ws = new WebSocket(WS_URL);

let onDrawReceivedCallback = () => {}; // A placeholder function for external handlers

ws.onopen = () => {
  console.log("WebSocket connected to server."); // When we implement rooms or persistence, a message can be sent here.
};

ws.onerror = (error) => {
  console.error("WebSocket Error:", error);
};

ws.onclose = () => {
  console.log("WebSocket disconnected.");
};

// This function handles incoming messages from the server
ws.onmessage = (event) => {
  try {
    const message = JSON.parse(event.data); // Handle STROKE data for rendering

    if (message.type === "STROKE") {
      // Call the canvas function to draw the received segment.
      // Pass 'false' to prevent re-sending it back to the server.
      DrawingCanvas.drawSegment(message.data, false);
    } // Pass the parsed message to any registered callback (used for CURSOR, USER_JOIN, etc.)

    onDrawReceivedCallback(message);
  } catch (e) {
    console.error("Error parsing incoming message:", e);
  }
};
// --- Data Sending Functions ---

/**
 * Sends a drawing segment's data (type: STROKE) to the WebSocket server.
 * @param {object} segmentData - The drawing segment (x1, y1, x2, y2, color, width).
 */
function sendDrawingData(segmentData) {
  if (ws.readyState === WebSocket.OPEN) {
    const message = {
      type: "STROKE",
      data: segmentData,
    };
    ws.send(JSON.stringify(message));
  }
}

/**
 * Sends a non-stroke control message (e.g., CURSOR, UNDO, USER_JOIN) to the server.
 * @param {string} type - The message type.
 * @param {object} data - The payload.
 */
function sendControlMessage(type, data) {
  if (ws.readyState === WebSocket.OPEN) {
    const message = {
      type: type,
      data: data,
    };
    ws.send(JSON.stringify(message));
  }
}

// Expose functions required by other modules
window.WebSocketClient = {
  sendDrawingData: sendDrawingData,
  sendControlMessage: sendControlMessage, // EXPOSED: New function for non-drawing messages
  setOnDrawReceived: (callback) => {
    onDrawReceivedCallback = callback;
  },
};
