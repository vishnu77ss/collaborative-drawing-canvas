# Real-Time Collaborative Drawing Canvas

## Project Overview

This project is a high-performance, real-time multi-user drawing application built entirely using **Vanilla JavaScript** (no frontend frameworks like React or Vue) and **Native WebSockets/Node.js**.

It demonstrates mastery in client-side Canvas API operations, real-time data serialization, state synchronization, and implementing complex features like global undo/redo.

## Live Demo

[Link to your Vercel/Heroku deployment]

## Technical Stack

- **Frontend:** Vanilla JavaScript, HTML5 Canvas API, CSS3
- **Backend:** Node.js, Express, Native WebSockets (`ws` library)

## Setup and Installation

### Prerequisites

- Node.js (v14+) and npm

### Steps

1.  **Clone the repository:**
    ```bash
    git clone [your-repo-link] collaborative-canvas
    cd collaborative-canvas
    ```
2.  **Install dependencies:**
    ```bash
    npm install
    cd server
    npm install express ws
    cd ..
    ```
3.  **Start the server:**
    ```bash
    npm start
    ```
    _The server will run on `http://localhost:3000`._

## How to Test (Multiple Users)

1.  Start the server using `npm start`.
2.  Open `http://localhost:3000` in **at least two separate browser tabs or windows** (using an Incognito window often works best).
3.  **Collaboration Check:** Draw a line in Window 1; it should appear instantly in Window 2.
4.  **Cursor Check:** Move the mouse over the canvas in Window 1; a color-coded cursor indicator will appear in Window 2.
5.  **Undo Test:** Draw a stroke in each window. Click the "Undo Last Stroke (Global)" button in **either** window. The last stroke, regardless of who drew it, should disappear from both windows.

## Time Spent on the Project

- **Feature Implementation:** ~ [Estimate your time, e.g., 15] hours
- **Documentation & Polish:** ~ [Estimate your time, e.g., 5] hours
- **Total:** ~ [Estimate Total] hours

## Known Limitations / Trade-offs

- **No User Authentication:** Users are assigned a random color and an incremental ID on connection.
- **No Drawing Persistence:** Strokes are lost if the server is restarted (persistence via MongoDB/Postgres is the next logical step).
- **Performance:** History management uses full canvas redraw on UNDO/REDO, which is simple and consistent but scales poorly to tens of thousands of strokes (Optimization strategies are discussed in `ARCHITECTURE.md`).
