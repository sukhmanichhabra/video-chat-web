# Video Calling Application

A real-time video calling application built with Node.js, React, WebSocket, and WebRTC.

## Features

- 🎥 Real-time video calling
- 🎤 Audio communication
- 🏠 Room-based system
- 📱 Responsive design
- 🔄 Toggle video/audio controls
- 👥 Multiple participants support

## Tech Stack

- **Backend**: Node.js, Express, Socket.IO
- **Frontend**: React.js, Socket.IO Client
- **WebRTC**: For peer-to-peer video/audio streaming
- **CSS**: Custom styling with responsive design

## Getting Started

### Prerequisites

- Node.js (v14 or higher)
- npm
- A modern web browser with WebRTC support

### Installation

1. Install server dependencies:
```bash
npm install
```

2. Install client dependencies:
```bash
cd client
npm install
cd ..
```

### Running the Application

1. Start the server:
```bash
npm start
```
The server will run on http://localhost:5000

2. In a new terminal, start the client:
```bash
cd client
npm start
```
The client will run on http://localhost:3000

### Usage

1. Open your browser and go to http://localhost:3000
2. Enter your name
3. Either:
   - Enter an existing Room ID to join a room, or
   - Click "Create New Room" to create a new room
4. Share the Room ID with others to invite them
5. Allow camera and microphone access when prompted
6. Start your video call!

### Controls

- 📹 Video toggle button - Turn your camera on/off
- 🎤 Audio toggle button - Mute/unmute your microphone
- "Leave Room" button - Exit the current video call

## Browser Compatibility

This application requires a modern browser with WebRTC support:
- Chrome 56+
- Firefox 55+
- Safari 11+
- Edge 79+

## Network Requirements

- For local testing: Works on localhost
- For production: Requires HTTPS and proper STUN/TURN servers for NAT traversal

## Project Structure

```
├── server.js              # Express server with Socket.IO
├── package.json           # Server dependencies
├── client/
│   ├── src/
│   │   ├── components/
│   │   │   ├── RoomJoin.js    # Room joining interface
│   │   │   ├── RoomJoin.css   # Styling for room join
│   │   │   ├── VideoCall.js   # Main video call component
│   │   │   └── VideoCall.css  # Styling for video call
│   │   ├── App.js         # Main React component
│   │   ├── App.css        # Global styles
│   │   └── index.js       # React entry point
│   └── package.json       # Client dependencies
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

This project is open source and available under the MIT License.
