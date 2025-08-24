import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import io from 'socket.io-client';
import './VideoCall.css';

// Remote Video Component
const RemoteVideo = ({ stream, userId }) => {
  const videoRef = useRef(null);
  const [hasStream, setHasStream] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [videoSize, setVideoSize] = useState({ width: 0, height: 0 });

  useEffect(() => {
    if (videoRef.current && stream) {
      console.log('Setting remote stream for video element:', userId, stream);
      console.log('Stream active:', stream.active);
      console.log('Stream tracks:', stream.getTracks());
      console.log('Video tracks enabled:', stream.getVideoTracks().map(t => t.enabled));
      
      videoRef.current.srcObject = stream;
      setHasStream(true);
      
      // Ensure video plays with multiple attempts
      const playVideo = async () => {
        try {
          console.log('Attempting to play video for:', userId);
          await videoRef.current.play();
          console.log('Remote video playing successfully for:', userId);
          setIsPlaying(true);
        } catch (error) {
          console.error('Error playing remote video for:', userId, error);
          setIsPlaying(false);
          // Try again after a short delay
          setTimeout(() => {
            videoRef.current.play()
              .then(() => {
                console.log('Remote video playing on retry for:', userId);
                setIsPlaying(true);
              })
              .catch(e => {
                console.log('Second play attempt failed for:', userId, e);
                setIsPlaying(false);
              });
          }, 1000);
        }
      };
      
      // Wait for metadata to load before attempting to play
      videoRef.current.onloadedmetadata = () => {
        console.log('Remote video metadata loaded for:', userId);
        const video = videoRef.current;
        setVideoSize({ width: video.videoWidth, height: video.videoHeight });
        console.log('Video dimensions:', video.videoWidth, 'x', video.videoHeight);
        playVideo();
      };
      
      // Additional event listeners for debugging
      videoRef.current.oncanplay = () => {
        console.log('Remote video can play for:', userId);
        if (videoRef.current.paused) {
          console.log('Video is paused, attempting to play...');
          playVideo();
        }
      };
      
      videoRef.current.onplaying = () => {
        console.log('Remote video is now playing for:', userId);
        setIsPlaying(true);
      };
      
      videoRef.current.onpause = () => {
        console.log('Remote video paused for:', userId);
        setIsPlaying(false);
      };
      
      videoRef.current.onstalled = () => {
        console.log('Remote video stalled for:', userId);
      };
      
      videoRef.current.onwaiting = () => {
        console.log('Remote video waiting for:', userId);
      };
      
      // If metadata is already loaded, try to play immediately
      if (videoRef.current.readyState >= 1) {
        console.log('Video metadata already loaded, playing immediately');
        playVideo();
      }
    } else {
      setHasStream(false);
      setIsPlaying(false);
      setVideoSize({ width: 0, height: 0 });
    }
  }, [stream, userId]);

  return (
    <div className="remote-video-container" data-user={userId}>
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted={false}
        className="remote-video"
        data-user={userId}
        style={{
          backgroundColor: hasStream && isPlaying ? 'transparent' : '#333',
          minHeight: '200px',
          minWidth: '300px'
        }}
        onError={(e) => {
          console.error('Remote video error for:', userId, e);
          console.error('Error details:', e.target.error);
        }}
      />
      <div className="user-label">{userId.split('-')[0]}</div>
      {!hasStream && (
        <div style={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          color: 'white',
          textAlign: 'center'
        }}>
          <div>Waiting for video...</div>
        </div>
      )}
      {hasStream && !isPlaying && (
        <div style={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          color: 'yellow',
          textAlign: 'center',
          background: 'rgba(0,0,0,0.7)',
          padding: '10px',
          borderRadius: '4px'
        }}>
          <div>Stream received but not playing</div>
          <div>Size: {videoSize.width}x{videoSize.height}</div>
          <div>Tracks: {stream?.getTracks().length || 0}</div>
        </div>
      )}
    </div>
  );
};

const VideoCall = ({ roomId, userId, onLeaveRoom }) => {
  const localVideoRef = useRef(null);
  const localStreamRef = useRef(null);
  const socketRef = useRef(null);
  const peerConnectionsRef = useRef({});
  
  const [isVideoEnabled, setIsVideoEnabled] = useState(true);
  const [isAudioEnabled, setIsAudioEnabled] = useState(true);
  const [connectedUsers, setConnectedUsers] = useState([]);
  const [isConnecting, setIsConnecting] = useState(true);
  const [remoteStreams, setRemoteStreams] = useState({});
  const [localStream, setLocalStream] = useState(null); // Add state for local stream

  // ICE servers configuration for WebRTC
  const iceServers = useMemo(() => ({
    iceServers: [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' },
    ]
  }), []);

  // Initialize local stream
  const initializeLocalStream = useCallback(async () => {
    try {
      console.log('🎥 Requesting camera and microphone access...');
      const stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true
      });
      
      console.log('✅ Got local stream with tracks:', stream.getTracks().length);
      localStreamRef.current = stream;
      setLocalStream(stream); // Update state to trigger re-render
      
      // Set local video immediately
      if (localVideoRef.current) {
        console.log('🖥️ Setting local video element source');
        localVideoRef.current.srcObject = stream;
        
        // Ensure local video plays
        localVideoRef.current.onloadedmetadata = () => {
          console.log('📺 Local video metadata loaded');
          localVideoRef.current.play()
            .then(() => console.log('✅ Local video playing'))
            .catch(e => console.log('❌ Local video play failed:', e));
        };
      } else {
        console.log('⚠️ Local video ref not available yet');
      }
      
      // Add tracks to existing peer connections
      Object.entries(peerConnectionsRef.current).forEach(([targetUserId, peerConnection]) => {
        console.log('🔗 Adding local tracks to existing connection for:', targetUserId);
        
        // Check what tracks are already added
        const existingSenders = peerConnection.getSenders();
        console.log('Existing senders count:', existingSenders.length);
        
        stream.getTracks().forEach(track => {
          const existingSender = existingSenders.find(sender => sender.track === track);
          if (!existingSender) {
            console.log(`➕ Adding ${track.kind} track to existing connection for:`, targetUserId);
            peerConnection.addTrack(track, stream);
          } else {
            console.log(`✅ ${track.kind} track already exists for:`, targetUserId);
          }
        });
      });
      
      // Send offers to users who are waiting
      if (socketRef.current && connectedUsers.length > 0) {
        console.log('🚀 Local stream ready! Initiating offers for all connected users...');
        
        // Wait a bit to ensure all peer connections are ready
        setTimeout(() => {
          connectedUsers.forEach(async (user) => {
            const peerConnection = peerConnectionsRef.current[user];
            if (peerConnection) {
              try {
                console.log('📤 Creating delayed offer for user:', user);
                const offer = await peerConnection.createOffer();
                await peerConnection.setLocalDescription(offer);
                
                console.log('📬 Sending delayed offer to:', user);
                socketRef.current.emit('offer', {
                  sdp: offer,
                  target: user
                });
              } catch (error) {
                console.error('❌ Error creating delayed offer for:', user, error);
              }
            }
          });
        }, 500); // Small delay to ensure peer connections are ready
      }
      
      setIsConnecting(false);
      return stream;
    } catch (error) {
      console.error('Error accessing media devices:', error);
      setIsConnecting(false);
      // Don't call onLeaveRoom immediately, give user a chance to allow permissions
      alert('Camera and microphone access is required for video calls. Please refresh and allow access.');
      // Keep the socket connection alive even if media fails
    }
  }, [onLeaveRoom]);

  // Ensure local video is displayed
  useEffect(() => {
    if (localStream && localVideoRef.current) {
      console.log('🔧 Setting local video source in effect');
      localVideoRef.current.srcObject = localStream;
      
      localVideoRef.current.onloadedmetadata = () => {
        console.log('📺 Local video metadata loaded in effect');
        localVideoRef.current.play()
          .then(() => console.log('✅ Local video playing in effect'))
          .catch(e => console.log('❌ Local video play failed in effect:', e));
      };
    }
  }, [localStream]); // Re-run when stream changes

  // Force offer creation if we have connected users but no remote streams
  useEffect(() => {
    if (localStream && connectedUsers.length > 0 && Object.keys(remoteStreams).length === 0) {
      console.log('🔍 Detected connected users but no remote streams. Force creating offers...');
      
      const forceOfferTimer = setTimeout(() => {
        connectedUsers.forEach(async (user) => {
          const peerConnection = peerConnectionsRef.current[user];
          if (peerConnection && socketRef.current) {
            try {
              console.log('🚨 Force creating offer for user:', user);
              const offer = await peerConnection.createOffer();
              await peerConnection.setLocalDescription(offer);
              
              console.log('📬 Force sending offer to:', user);
              socketRef.current.emit('offer', {
                sdp: offer,
                target: user
              });
            } catch (error) {
              console.error('❌ Error force creating offer for:', user, error);
            }
          }
        });
      }, 2000); // Wait 2 seconds before force creating offers
      
      return () => clearTimeout(forceOfferTimer);
    }
  }, [localStream, connectedUsers, remoteStreams]);

  // Create peer connection
  const createPeerConnection = useCallback((targetUserId) => {
    console.log('Creating peer connection for:', targetUserId);
    const peerConnection = new RTCPeerConnection(iceServers);
    
    // Add local stream tracks to peer connection
    if (localStreamRef.current) {
      console.log('Adding tracks to peer connection for:', targetUserId);
      localStreamRef.current.getTracks().forEach(track => {
        console.log(`Adding ${track.kind} track for:`, targetUserId);
        peerConnection.addTrack(track, localStreamRef.current);
      });
    } else {
      console.log('No local stream available yet for:', targetUserId);
    }

    // Handle remote stream - This is critical for receiving video
    peerConnection.ontrack = (event) => {
      console.log('🎥 RECEIVED REMOTE TRACK from:', targetUserId);
      console.log('Track kind:', event.track.kind);
      console.log('Track enabled:', event.track.enabled);
      console.log('Track readyState:', event.track.readyState);
      console.log('Event streams length:', event.streams.length);
      
      const [remoteStream] = event.streams;
      
      if (remoteStream) {
        console.log('🎬 Setting remote stream for:', targetUserId);
        console.log('Stream ID:', remoteStream.id);
        console.log('Stream active:', remoteStream.active);
        console.log('Stream tracks:', remoteStream.getTracks().map(t => `${t.kind}:${t.enabled}`));
        console.log('Video tracks:', remoteStream.getVideoTracks().length);
        console.log('Audio tracks:', remoteStream.getAudioTracks().length);
        
        // Ensure we update the state with the new stream
        setRemoteStreams(prev => {
          const newState = {
            ...prev,
            [targetUserId]: remoteStream
          };
          console.log('📺 Updated remote streams state. Total streams:', Object.keys(newState).length);
          console.log('Remote stream users:', Object.keys(newState));
          return newState;
        });
        
        // Force a re-render by updating connected users if needed
        setConnectedUsers(prev => {
          if (!prev.includes(targetUserId)) {
            console.log('Adding user to connected users list:', targetUserId);
            return [...prev, targetUserId];
          }
          return prev;
        });
        
        // Additional verification
        setTimeout(() => {
          console.log('🔍 Stream verification for:', targetUserId);
          console.log('Stream still active:', remoteStream.active);
          console.log('Video tracks still enabled:', 
            remoteStream.getVideoTracks().map(t => t.enabled));
        }, 1000);
        
      } else {
        console.error('❌ No remote stream received in event for:', targetUserId);
        console.log('Event details:', event);
      }
    };

    // Handle ICE candidates
    peerConnection.onicecandidate = (event) => {
      if (event.candidate) {
        console.log('Sending ICE candidate to:', targetUserId);
        socketRef.current.emit('ice-candidate', {
          candidate: event.candidate,
          target: targetUserId
        });
      }
    };

    // Handle connection state changes
    peerConnection.onconnectionstatechange = () => {
      console.log(`Connection state for ${targetUserId}:`, peerConnection.connectionState);
      
      // Remove stream if connection is closed
      if (peerConnection.connectionState === 'closed' || peerConnection.connectionState === 'failed') {
        setRemoteStreams(prev => {
          const newStreams = { ...prev };
          delete newStreams[targetUserId];
          return newStreams;
        });
      }
    };

    peerConnectionsRef.current[targetUserId] = peerConnection;
    return peerConnection;
  }, [iceServers]);

  // Initialize socket connection
  useEffect(() => {
    console.log('Initializing socket connection for room:', roomId, 'user:', userId);
    // Initialize socket connection immediately, don't wait for local stream
    socketRef.current = io('http://localhost:5000', {
      transports: ['websocket', 'polling']
    });
    
    const socket = socketRef.current;

    // Connection event handlers
    socket.on('connect', () => {
      console.log('Connected to server, joining room:', roomId, 'as user:', userId);
      socket.emit('join-room', roomId, userId);
    });

    socket.on('connect_error', (error) => {
      console.error('Connection error:', error);
    });

    socket.on('disconnect', (reason) => {
      console.log('Disconnected:', reason);
    });

    // Handle existing users in room
    socket.on('existing-users', (users) => {
      console.log('📋 Existing users in room:', users);
      setConnectedUsers(users);
      
      // Create peer connections for existing users
      users.forEach(async (user) => {
        console.log('🔗 Creating peer connection for existing user:', user);
        const peerConnection = createPeerConnection(user);
        
        // Always try to create an offer if we have local stream
        if (localStreamRef.current) {
          console.log('📤 Creating offer for existing user:', user);
          try {
            const offer = await peerConnection.createOffer();
            await peerConnection.setLocalDescription(offer);
            
            console.log('📬 Sending offer to existing user:', user);
            socket.emit('offer', {
              sdp: offer,
              target: user
            });
          } catch (error) {
            console.error('❌ Error creating offer for existing user:', user, error);
          }
        } else {
          console.log('⏳ Local stream not ready yet for existing user:', user);
        }
      });
    });

    // Handle new user joined
    socket.on('user-joined', (newUserId) => {
      console.log('🆕 User joined:', newUserId);
      setConnectedUsers(prev => [...prev, newUserId]);
      
      // Create peer connection for new user
      const peerConnection = createPeerConnection(newUserId);
      
      // CRITICAL FIX: Both users should initiate offers
      // The user who joined first should create an offer to the new user
      if (localStreamRef.current) {
        console.log('🚀 Creating offer for new user (I am existing user):', newUserId);
        (async () => {
          try {
            const offer = await peerConnection.createOffer();
            await peerConnection.setLocalDescription(offer);
            
            console.log('📬 Sending offer to new user:', newUserId);
            socket.emit('offer', {
              sdp: offer,
              target: newUserId
            });
          } catch (error) {
            console.error('❌ Error creating offer for new user:', newUserId, error);
          }
        })();
      } else {
        console.log('⏳ No local stream yet, will send offer later to:', newUserId);
      }
    });

    // Handle user left
    socket.on('user-left', (leftUserId) => {
      console.log('User left:', leftUserId);
      setConnectedUsers(prev => prev.filter(id => id !== leftUserId));
      
      // Clean up peer connection and remote stream
      if (peerConnectionsRef.current[leftUserId]) {
        peerConnectionsRef.current[leftUserId].close();
        delete peerConnectionsRef.current[leftUserId];
      }
      
      // Remove remote stream from state
      setRemoteStreams(prev => {
        const newStreams = { ...prev };
        delete newStreams[leftUserId];
        return newStreams;
      });
    });

    // Handle WebRTC signaling
    socket.on('offer', async (data) => {
      const { sdp, sender } = data;
      console.log('📨 Received offer from:', sender);
      
      // Make sure we have a peer connection for this user
      let peerConnection = peerConnectionsRef.current[sender];
      if (!peerConnection) {
        console.log('Creating new peer connection for offer from:', sender);
        peerConnection = createPeerConnection(sender);
      }
      
      // CRITICAL: Ensure local tracks are added BEFORE processing offer
      if (localStreamRef.current) {
        console.log('🎵 Ensuring local tracks are added before processing offer');
        const existingSenders = peerConnection.getSenders();
        const localTracks = localStreamRef.current.getTracks();
        
        console.log(`Current senders: ${existingSenders.length}, Local tracks: ${localTracks.length}`);
        
        // Add tracks that aren't already added
        localTracks.forEach(track => {
          const existingSender = existingSenders.find(s => s.track === track);
          if (!existingSender) {
            console.log(`🎯 Adding local ${track.kind} track to peer connection for:`, sender);
            peerConnection.addTrack(track, localStreamRef.current);
          } else {
            console.log(`✅ Local ${track.kind} track already exists for:`, sender);
          }
        });
      } else {
        console.warn('⚠️ No local stream available when processing offer from:', sender);
      }
      
      try {
        console.log('📝 Setting remote description from offer...');
        await peerConnection.setRemoteDescription(new RTCSessionDescription(sdp));
        
        console.log('📤 Creating answer...');
        const answer = await peerConnection.createAnswer();
        await peerConnection.setLocalDescription(answer);
        
        console.log('📬 Sending answer to:', sender);
        socket.emit('answer', {
          sdp: answer,
          target: sender
        });
        
        console.log('✅ Successfully processed offer and sent answer to:', sender);
        
        // Remove the reverse offer approach - it can cause conflicts
      } catch (error) {
        console.error('❌ Error handling offer from:', sender, error);
      }
    });

    socket.on('answer', async (data) => {
      const { sdp, sender } = data;
      console.log('📨 Received answer from:', sender);
      
      const peerConnection = peerConnectionsRef.current[sender];
      if (peerConnection) {
        try {
          console.log('📝 Setting remote description from answer...');
          await peerConnection.setRemoteDescription(new RTCSessionDescription(sdp));
          console.log('✅ Successfully set remote description for answer from:', sender);
          
          // Log connection state
          setTimeout(() => {
            console.log(`🔗 Connection state for ${sender}:`, peerConnection.connectionState);
            console.log(`🧊 ICE connection state for ${sender}:`, peerConnection.iceConnectionState);
          }, 1000);
          
        } catch (error) {
          console.error('❌ Error handling answer from:', sender, error);
        }
      } else {
        console.error('❌ No peer connection found for answer from:', sender);
      }
    });

    socket.on('ice-candidate', async (data) => {
      const { candidate, sender } = data;
      console.log('🧊 Received ICE candidate from:', sender);
      
      const peerConnection = peerConnectionsRef.current[sender];
      if (peerConnection) {
        try {
          await peerConnection.addIceCandidate(new RTCIceCandidate(candidate));
          console.log('✅ Added ICE candidate from:', sender);
        } catch (error) {
          console.error('❌ Error adding ICE candidate from:', sender, error);
        }
      } else {
        console.error('❌ No peer connection found for ICE candidate from:', sender);
      }
    });

    return () => {
      console.log('Cleaning up socket connection');
      socket.disconnect();
    };
  }, [roomId, userId, createPeerConnection]);

  // Initialize local stream when component mounts
  useEffect(() => {
    initializeLocalStream();
    
    return () => {
      // Cleanup on unmount
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach(track => track.stop());
      }
      
      // Store the current value to avoid stale closure
      const currentPeerConnections = peerConnectionsRef.current;
      Object.values(currentPeerConnections).forEach(pc => pc.close());
      
      if (socketRef.current) {
        socketRef.current.emit('leave-room');
        socketRef.current.disconnect();
      }
    };
  }, [initializeLocalStream]);

  // Toggle video
  const toggleVideo = () => {
    if (localStreamRef.current) {
      const videoTrack = localStreamRef.current.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.enabled = !videoTrack.enabled;
        setIsVideoEnabled(videoTrack.enabled);
      }
    }
  };

  // Toggle audio
  const toggleAudio = () => {
    if (localStreamRef.current) {
      const audioTrack = localStreamRef.current.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled;
        setIsAudioEnabled(audioTrack.enabled);
      }
    }
  };

  // Leave room
  const handleLeaveRoom = () => {
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach(track => track.stop());
    }
    
    Object.values(peerConnectionsRef.current).forEach(pc => pc.close());
    
    if (socketRef.current) {
      socketRef.current.emit('leave-room');
      socketRef.current.disconnect();
    }
    
    onLeaveRoom();
  };

  if (isConnecting) {
    return (
      <div className="video-call-container">
        <div className="connecting-screen">
          <div className="spinner"></div>
          <h2>Connecting to room...</h2>
          <p>Please allow camera and microphone access</p>
        </div>
      </div>
    );
  }

  return (
    <div className="video-call-container">
      <div className="room-header">
        <h2>Room: {roomId}</h2>
        <p>Connected as: {userId.split('-')[0]}</p>
        <p>Participants: {connectedUsers.length + 1}</p>
      </div>

      <div className="videos-container">
        {/* Local video */}
        <div className="local-video-container">
          <video
            ref={localVideoRef}
            autoPlay
            muted
            playsInline
            className="local-video"
            style={{
              backgroundColor: localStream ? 'transparent' : '#333'
            }}
            onLoadedMetadata={() => console.log('📺 Local video metadata loaded')}
            onPlay={() => console.log('▶️ Local video started playing')}
            onError={(e) => console.error('❌ Local video error:', e)}
          />
          <div className="user-label">You</div>
          
          {/* Local video debug info */}
          <div style={{
            position: 'absolute',
            top: '5px',
            left: '5px',
            background: 'rgba(0,0,0,0.7)',
            color: 'white',
            padding: '5px',
            fontSize: '10px',
            borderRadius: '3px'
          }}>
            <div>Local stream: {localStream ? '✅' : '❌'}</div>
            <div>Tracks: {localStream?.getTracks().length || 0}</div>
          </div>
        </div>

        {/* Remote videos container */}
        <div className="remote-videos">
          {/* Debug info */}
          <div style={{ color: 'white', padding: '10px', fontSize: '12px' }}>
            <div>Remote streams count: {Object.keys(remoteStreams).length}</div>
            <div>Connected users: {connectedUsers.join(', ')}</div>
            <div>Remote stream users: {Object.keys(remoteStreams).join(', ')}</div>
          </div>
          
          {Object.entries(remoteStreams).map(([userId, stream]) => {
            console.log('🎬 Rendering RemoteVideo for:', userId, 'Stream:', stream);
            return (
              <RemoteVideo key={userId} stream={stream} userId={userId} />
            );
          })}
          
          {Object.keys(remoteStreams).length === 0 && connectedUsers.length > 0 && (
            <div style={{
              color: 'yellow',
              padding: '20px',
              textAlign: 'center',
              background: 'rgba(255,193,7,0.1)',
              border: '1px solid #ffc107',
              borderRadius: '8px',
              margin: '10px'
            }}>
              <div>🔄 Waiting for video streams...</div>
              <div>Connected users: {connectedUsers.length}</div>
              <div>Remote streams: {Object.keys(remoteStreams).length}</div>
            </div>
          )}
        </div>
      </div>

      <div className="controls">
        <button
          onClick={toggleVideo}
          className={`control-btn ${!isVideoEnabled ? 'disabled' : ''}`}
        >
          {isVideoEnabled ? '📹' : '📹❌'}
        </button>
        
        <button
          onClick={toggleAudio}
          className={`control-btn ${!isAudioEnabled ? 'disabled' : ''}`}
        >
          {isAudioEnabled ? '🎤' : '🎤❌'}
        </button>
        
        <button onClick={handleLeaveRoom} className="leave-btn">
          Leave Room
        </button>
      </div>
    </div>
  );
};

export default VideoCall;
