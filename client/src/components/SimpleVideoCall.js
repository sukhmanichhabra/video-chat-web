import React, { useEffect, useRef, useState } from 'react';
import io from 'socket.io-client';

const SimpleVideoCall = ({ roomId, userId, onLeaveRoom }) => {
  const socketRef = useRef(null);
  const [connectedUsers, setConnectedUsers] = useState([]);
  const [connectionStatus, setConnectionStatus] = useState('connecting');

  useEffect(() => {
    console.log('🚀 Initializing socket for room:', roomId, 'user:', userId);
    
    // Create socket connection
    socketRef.current = io('http://localhost:5000', {
      transports: ['websocket', 'polling'],
      forceNew: true
    });
    
    const socket = socketRef.current;

    socket.on('connect', () => {
      console.log('✅ Connected to server with ID:', socket.id);
      setConnectionStatus('connected');
      socket.emit('join-room', roomId, userId);
    });

    socket.on('connect_error', (error) => {
      console.error('❌ Connection error:', error);
      setConnectionStatus('error');
    });

    socket.on('disconnect', (reason) => {
      console.log('🔌 Disconnected:', reason);
      setConnectionStatus('disconnected');
    });

    socket.on('existing-users', (users) => {
      console.log('👥 Existing users in room:', users);
      setConnectedUsers(users);
    });

    socket.on('user-joined', (newUserId) => {
      console.log('➕ User joined:', newUserId);
      setConnectedUsers(prev => [...prev, newUserId]);
    });

    socket.on('user-left', (leftUserId) => {
      console.log('➖ User left:', leftUserId);
      setConnectedUsers(prev => prev.filter(id => id !== leftUserId));
    });

    // Cleanup function
    return () => {
      console.log('🧹 Cleaning up socket connection');
      if (socket) {
        socket.emit('leave-room');
        socket.disconnect();
      }
    };
  }, [roomId, userId]);

  const handleLeaveRoom = () => {
    if (socketRef.current) {
      socketRef.current.emit('leave-room');
      socketRef.current.disconnect();
    }
    onLeaveRoom();
  };

  return (
    <div style={{ padding: '20px', fontFamily: 'Arial, sans-serif' }}>
      <h2>Simple Video Call Test</h2>
      <div style={{ marginBottom: '20px' }}>
        <p><strong>Room:</strong> {roomId}</p>
        <p><strong>User:</strong> {userId}</p>
        <p><strong>Status:</strong> <span style={{ 
          color: connectionStatus === 'connected' ? 'green' : 
                connectionStatus === 'error' ? 'red' : 'orange' 
        }}>
          {connectionStatus}
        </span></p>
        <p><strong>Connected Users:</strong> {connectedUsers.length}</p>
      </div>

      {connectedUsers.length > 0 && (
        <div style={{ marginBottom: '20px' }}>
          <h3>Other Users in Room:</h3>
          <ul>
            {connectedUsers.map(user => (
              <li key={user} style={{ marginBottom: '5px' }}>
                {user.split('-')[0]} ({user})
              </li>
            ))}
          </ul>
        </div>
      )}

      <button 
        onClick={handleLeaveRoom}
        style={{
          padding: '10px 20px',
          backgroundColor: '#ff4444',
          color: 'white',
          border: 'none',
          borderRadius: '5px',
          cursor: 'pointer'
        }}
      >
        Leave Room
      </button>
    </div>
  );
};

export default SimpleVideoCall;
