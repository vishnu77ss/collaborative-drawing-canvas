// client/main.js

// Global state to track all remote users and their data (cursor position, color, etc.)
const remoteUsers = new Map(); // Map<userId, {x, y, color}>

// Get canvas context for rendering cursors
const canvas = DrawingCanvas.canvas;
const ctx = DrawingCanvas.ctx;

// --- 1. Animation Loop for Cursors ---

/**
 * Renders all active remote cursors on the canvas.
 */
function renderRemoteCursors() {
  // FIX: Use very low transparency (0.005) to minimize the 'disappearing' drawing effect.
  ctx.fillStyle = "rgba(255, 255, 255, 0.005)";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  remoteUsers.forEach((user, userId) => {
    // Draw the cursor marker (e.g., a colored circle)
    ctx.beginPath();
    ctx.arc(user.x, user.y, 8, 0, Math.PI * 2, true);
    ctx.fillStyle = user.color;
    ctx.fill(); // Draw a small pointer triangle

    ctx.beginPath();
    ctx.moveTo(user.x, user.y);
    ctx.lineTo(user.x + 15, user.y + 15);
    ctx.strokeStyle = user.color;
    ctx.lineWidth = 2;
    ctx.stroke(); // Display user ID/Name

    ctx.font = "12px sans-serif";
    ctx.fillStyle = "#2c3e50"; // Use a dark color for text on the white canvas
    ctx.fillText(`User ${userId}`, user.x + 10, user.y - 10);
  }); // Request the next frame to keep the cursors animating

  requestAnimationFrame(renderRemoteCursors);
}

// --- 2. WebSocket Message Handler (Unchanged from Step 9) ---

function handleRemoteUserMessage(message) {
  const data = message.data;

  switch (message.type) {
    case "USER_JOIN":
      remoteUsers.set(data.id, {
        color: data.color,
        x: -100,
        y: -100,
      });
      console.log(`User ${data.id} joined.`);
      break;

    case "USER_LEAVE":
      remoteUsers.delete(data.id);
      console.log(`User ${data.id} left.`);
      break;

    case "USER_LIST":
      data.forEach((user) => {
        remoteUsers.set(user.id, {
          color: user.color,
          x: -100,
          y: -100,
        });
      });
      console.log(`Received initial user list: ${data.length} users.`);
      break;

    case "CURSOR":
      if (remoteUsers.has(data.userId)) {
        const user = remoteUsers.get(data.userId);
        user.x = data.x;
        user.y = data.y;
        remoteUsers.set(data.userId, user);
      }
      break;

    case "HISTORY_UPDATE": // Clear the local canvas completely and redraw the history
      DrawingCanvas.clearCanvas();

      const history = message.data;
      history.forEach((stroke) => {
        stroke.segments.forEach((segment) => {
          DrawingCanvas.drawSegment(segment, false);
        });
      });
      console.log(
        `Canvas redrawn with ${history.length} strokes after update.`
      );
      break;
  }
}

// --- 3. Initialization ---

function init() {
  // 1. Start the Drawing Canvas module
  DrawingCanvas.init(); // 2. Register the handler for remote user messages

  WebSocketClient.setOnDrawReceived(handleRemoteUserMessage); // 3. Start the cursor animation loop

  requestAnimationFrame(renderRemoteCursors); // 4. Add Undo Listener

  document.getElementById("undo-button").addEventListener("click", () => {
    WebSocketClient.sendControlMessage("UNDO", {});
    console.log("UNDO request sent to server.");
  });

  // 5. Add Redo Listener
  document.getElementById("redo-button").addEventListener("click", () => {
    WebSocketClient.sendControlMessage("REDO", {});
    console.log("REDO request sent to server.");
  });

  // 6. Add Color Picker Logic (Updated default color to Black)
  const colorButtons = document.querySelectorAll(".color-btn");
  colorButtons.forEach((button) => {
    button.addEventListener("click", (e) => {
      const newColor = e.target.getAttribute("data-color");

      // If a user selects white, they are effectively using the eraser (for this simple version)
      DrawingCanvas.setCurrentColor(newColor);

      // Update button styling (active state)
      colorButtons.forEach((btn) => btn.classList.remove("active"));
      e.target.classList.add("active");

      console.log(`Color set to ${newColor}`);
    });
    // Set the default color button (Black) as active on load
    if (button.getAttribute("data-color") === "#000000") {
      button.classList.add("active");
      // Set canvas initial color to black to match the button
      DrawingCanvas.setCurrentColor("#000000");
    }
  });

  console.log("Main application initialized.");
}

// Start the application
init();
