// client/canvas.js

const DrawingCanvas = (function () {
  // 1. Get the canvas element and the 2D drawing context
  const canvas = document.getElementById("drawing-canvas");
  const ctx = canvas.getContext("2d"); // Set the canvas's internal drawing size attributes (critical for coordinate system)

  canvas.width = 800;
  canvas.height = 600; // State variables for drawing

  let isDrawing = false;
  let lastX = 0;
  let lastY = 0;
  let currentColor = "black"; // Default drawing color
  let currentStrokeWidth = 5; // Default drawing width
  let cursorThrottleTimer = null;  // Used to limit cursor update frequency
  /**
   * Helper function to get the current mouse position relative to the canvas.
   */
  function getMousePosition(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  }
  /**
   * Core function to render a line segment on the canvas.
   */
  function draw(x1, y1, x2, y2, color, width, isLocal = true) {
    // 1. Canvas Rendering
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke(); // 2. Network Transmission (Only send data for strokes drawn locally)

    if (isLocal && window.WebSocketClient) {
      const segmentData = {
        x1: x1,
        y1: y1,
        x2: x2,
        y2: y2,
        color: color,
        width: width,
      }; // Send the segment data using the global WebSocket client
      WebSocketClient.sendDrawingData(segmentData);
    }
  } // --- Event Handlers --- // 1. Start Drawing (Mouse Down)

  function handleMouseDown(e) {
    isDrawing = true;
    const pos = getMousePosition(e);
    [lastX, lastY] = [pos.x, pos.y];
    draw(
      lastX,
      lastY,
      lastX + 0.1,
      lastY + 0.1,
      currentColor,
      currentStrokeWidth,
      true
    );
  } // 2. Continue Drawing (Mouse Move)

  function handleMouseMove(e) {
    if (!isDrawing) return;

    const pos = getMousePosition(e);

    draw(lastX, lastY, pos.x, pos.y, currentColor, currentStrokeWidth, true);

    [lastX, lastY] = [pos.x, pos.y];
  } // 3. Stop Drawing (Mouse Up or Mouse Out)

  function handleStopDrawing() {
    // Notify server that the complete stroke has ended
    if (isDrawing && window.WebSocketClient) {
      WebSocketClient.sendControlMessage("STROKE_END", {});
    }
    isDrawing = false;
  }
  /**
   * Sends non-drawing mouse position updates to the server, throttled for performance.
   */
  function handleCursorMove(e) {
    // Throttle the function to run at most every 50ms to limit network load
    if (cursorThrottleTimer) return; // Ensure we only track movement over the canvas area
    if (e.target.id !== canvas.id) return;

    cursorThrottleTimer = setTimeout(() => {
      cursorThrottleTimer = null; // Reset throttle

      const pos = getMousePosition(e);
      const cursorData = {
        x: pos.x,
        y: pos.y,
      };

      if (window.WebSocketClient) {
        // Send a dedicated CURSOR message type
        WebSocketClient.sendControlMessage("CURSOR", cursorData);
      }
    }, 50); // 50ms interval (20 times per second max)
  }
  /**
   * Clears the entire drawing area.
   */

  function clearCanvas() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  }

  /**
   * Allows external modules (main.js) to change the drawing color.
   */
  function setCurrentColor(newColor) {
    currentColor = newColor;
  } // --- Initialization ---

  function init() {
    // Add all the required event listeners to the canvas
    canvas.addEventListener("mousedown", handleMouseDown);
    canvas.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleStopDrawing);
    canvas.addEventListener("mouseout", handleStopDrawing); // Listen for mouse movement over the canvas area to track cursor position
    canvas.addEventListener("mousemove", handleCursorMove);

    console.log("Canvas drawing initialized.");
  } // Expose only the necessary functions/variables

  return {
    init: init,
    drawSegment: (data, isLocal = false) => {
      draw(data.x1, data.y1, data.x2, data.y2, data.color, data.width, isLocal);
    },
    clearCanvas: clearCanvas,
    setCurrentColor: setCurrentColor, // Exposed for UI control
    canvas: canvas,
    ctx: ctx,
    CANVAS_WIDTH: canvas.width,
    CANVAS_HEIGHT: canvas.height,
  };
})();

// Create a global reference
window.DrawingCanvas = DrawingCanvas;
