import React, { useState } from 'react';
import { v4 as uuidv4 } from 'uuid';
import './RoomJoin.css';

const RoomJoin = ({ onJoinRoom }) => {
  const [roomId, setRoomId] = useState('');
  const [name, setName] = useState('');

  const handleJoinRoom = () => {
    if (roomId.trim() && name.trim()) {
      const userId = `${name}-${uuidv4().slice(0, 8)}`;
      onJoinRoom(roomId.trim(), userId);
    }
  };

  const handleCreateRoom = () => {
    if (name.trim()) {
      const newRoomId = uuidv4().slice(0, 8);
      const userId = `${name}-${uuidv4().slice(0, 8)}`;
      onJoinRoom(newRoomId, userId);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      handleJoinRoom();
    }
  };

  return (
    <div className="room-join-container">
      <div className="room-join-card">
        <h1>Video Chat App</h1>
        <p>Join a video call with your friends!</p>
        
        <div className="input-group">
          <label htmlFor="name">Your Name</label>
          <input
            type="text"
            id="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Enter your name"
            onKeyPress={handleKeyPress}
          />
        </div>

        <div className="input-group">
          <label htmlFor="roomId">Room ID</label>
          <input
            type="text"
            id="roomId"
            value={roomId}
            onChange={(e) => setRoomId(e.target.value)}
            placeholder="Enter room ID to join existing room"
            onKeyPress={handleKeyPress}
          />
        </div>

        <div className="button-group">
          <button 
            onClick={handleJoinRoom}
            disabled={!roomId.trim() || !name.trim()}
            className="join-btn"
          >
            Join Room
          </button>
          
          <div className="divider">OR</div>
          
          <button 
            onClick={handleCreateRoom}
            disabled={!name.trim()}
            className="create-btn"
          >
            Create New Room
          </button>
        </div>

        <div className="info">
          <p>📹 Make sure to allow camera and microphone access</p>
          <p>🔗 Share the room ID with others to invite them</p>
        </div>
      </div>
    </div>
  );
};

export default RoomJoin;
