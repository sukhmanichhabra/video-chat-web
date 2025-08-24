import React, { useState } from 'react';
import './App.css';
import RoomJoin from './components/RoomJoin';
import VideoCall from './components/VideoCall';

function App() {
  const [roomId, setRoomId] = useState(null);
  const [userId, setUserId] = useState(null);

  const handleJoinRoom = (room, user) => {
    setRoomId(room);
    setUserId(user);
  };

  const handleLeaveRoom = () => {
    setRoomId(null);
    setUserId(null);
  };

  return (
    <div className="App">
      {!roomId ? (
        <RoomJoin onJoinRoom={handleJoinRoom} />
      ) : (
        <VideoCall 
          roomId={roomId} 
          userId={userId} 
          onLeaveRoom={handleLeaveRoom}
        />
      )}
    </div>
  );
}

export default App;
