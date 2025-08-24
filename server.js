const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const { v4: uuidv4 } = require('uuid');

const app = express();
const server = http.createServer(app);

// Configure CORS for Socket.IO
const io = socketIo(server, {
  cors: {
    origin: "http://localhost:3000",
    methods: ["GET", "POST"],
    credentials: true
  }
});

app.use(cors());
app.use(express.json());

// Store room information
const rooms = new Map();

// Store user information
const users = new Map();

io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  // Join a room
  socket.on('join-room', (roomId, userId) => {
    console.log(`User ${userId} (${socket.id}) joining room ${roomId}`);
    
    socket.join(roomId);
    socket.userId = userId;
    socket.roomId = roomId;

    // Store user info
    users.set(socket.id, { userId, roomId, socketId: socket.id });

    // Initialize room if it doesn't exist
    if (!rooms.has(roomId)) {
      rooms.set(roomId, new Set());
    }

    // Add user to room
    rooms.get(roomId).add(socket.id);

    // Notify others in the room that a new user joined
    socket.to(roomId).emit('user-joined', userId);

    // Send list of existing users in the room to the new user
    const roomUsers = Array.from(rooms.get(roomId))
      .filter(id => id !== socket.id)
      .map(id => users.get(id)?.userId)
      .filter(Boolean);
    
    socket.emit('existing-users', roomUsers);

    console.log(`Room ${roomId} now has ${rooms.get(roomId).size} users`);
  });

  // Handle WebRTC signaling
  socket.on('offer', (data) => {
    console.log('Offer from', socket.userId, 'to', data.target);
    
    // Find the target user's socket
    const targetSocket = Array.from(users.entries())
      .find(([, user]) => user.userId === data.target && user.roomId === socket.roomId);
    
    if (targetSocket) {
      const [targetSocketId] = targetSocket;
      io.to(targetSocketId).emit('offer', {
        sdp: data.sdp,
        sender: socket.userId,
        target: data.target
      });
    } else {
      // Fallback to room broadcast
      socket.to(socket.roomId).emit('offer', {
        sdp: data.sdp,
        sender: socket.userId,
        target: data.target
      });
    }
  });

  socket.on('answer', (data) => {
    console.log('Answer from', socket.userId, 'to', data.target);
    
    // Find the target user's socket
    const targetSocket = Array.from(users.entries())
      .find(([, user]) => user.userId === data.target && user.roomId === socket.roomId);
    
    if (targetSocket) {
      const [targetSocketId] = targetSocket;
      io.to(targetSocketId).emit('answer', {
        sdp: data.sdp,
        sender: socket.userId,
        target: data.target
      });
    } else {
      // Fallback to room broadcast
      socket.to(socket.roomId).emit('answer', {
        sdp: data.sdp,
        sender: socket.userId,
        target: data.target
      });
    }
  });

  socket.on('ice-candidate', (data) => {
    console.log('ICE candidate from', socket.userId, 'to', data.target);
    
    // Find the target user's socket
    const targetSocket = Array.from(users.entries())
      .find(([, user]) => user.userId === data.target && user.roomId === socket.roomId);
    
    if (targetSocket) {
      const [targetSocketId] = targetSocket;
      io.to(targetSocketId).emit('ice-candidate', {
        candidate: data.candidate,
        sender: socket.userId,
        target: data.target
      });
    } else {
      // Fallback to room broadcast
      socket.to(socket.roomId).emit('ice-candidate', {
        candidate: data.candidate,
        sender: socket.userId,
        target: data.target
      });
    }
  });

  // Handle disconnect
  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
    
    const userInfo = users.get(socket.id);
    if (userInfo) {
      const { roomId, userId } = userInfo;
      
      // Remove user from room
      if (rooms.has(roomId)) {
        rooms.get(roomId).delete(socket.id);
        
        // If room is empty, delete it
        if (rooms.get(roomId).size === 0) {
          rooms.delete(roomId);
        } else {
          // Notify others that user left
          socket.to(roomId).emit('user-left', userId);
        }
      }
      
      // Remove user info
      users.delete(socket.id);
    }
  });

  // Handle manual leave room
  socket.on('leave-room', () => {
    const userInfo = users.get(socket.id);
    if (userInfo) {
      const { roomId, userId } = userInfo;
      
      socket.leave(roomId);
      
      // Remove user from room
      if (rooms.has(roomId)) {
        rooms.get(roomId).delete(socket.id);
        
        // If room is empty, delete it
        if (rooms.get(roomId).size === 0) {
          rooms.delete(roomId);
        } else {
          // Notify others that user left
          socket.to(roomId).emit('user-left', userId);
        }
      }
      
      // Remove user info
      users.delete(socket.id);
    }
  });
});

// Basic route for health check
app.get('/', (req, res) => {
  res.json({ message: 'Video calling server is running!' });
});

// Get room info
app.get('/room/:roomId', (req, res) => {
  const roomId = req.params.roomId;
  const room = rooms.get(roomId);
  
  if (room) {
    const userCount = room.size;
    res.json({ roomId, userCount, exists: true });
  } else {
    res.json({ roomId, userCount: 0, exists: false });
  }
});

const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Socket.IO server ready for connections`);
});