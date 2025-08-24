#!/bin/bash

echo "🚀 Starting Multi-User Video Call Test"
echo "======================================"

# Check if server and client are running
SERVER_PID=$(ps aux | grep "node server.js" | grep -v grep | awk '{print $2}')
CLIENT_PID=$(ps aux | grep "react-scripts start" | grep -v grep | awk '{print $2}')

if [ -z "$SERVER_PID" ]; then
    echo "❌ Server not running. Starting server..."
    cd /Users/sukhmanichhabra/Documents/portfolio/vwebsocket
    npm start &
    sleep 3
else
    echo "✅ Server running (PID: $SERVER_PID)"
fi

if [ -z "$CLIENT_PID" ]; then
    echo "❌ Client not running. Starting client..."
    cd /Users/sukhmanichhabra/Documents/portfolio/vwebsocket/client
    npm start &
    sleep 5
else
    echo "✅ Client running (PID: $CLIENT_PID)"
fi

echo ""
echo "🌐 Test URLs:"
echo "  Main App: http://localhost:3000"
echo "  Debug Test: file:///Users/sukhmanichhabra/Documents/portfolio/vwebsocket/video-debug-test.html"
echo "  Multi-User Debug: file:///Users/sukhmanichhabra/Documents/portfolio/vwebsocket/multi-user-debug.html"

echo ""
echo "📋 Test Instructions:"
echo "1. Open http://localhost:3000 in two different browser windows/tabs"
echo "2. Join the same room (e.g., 'test-room') in both windows"
echo "3. Allow camera/microphone access in both windows"
echo "4. Check the browser console (F12) for detailed logs"
echo "5. Look for logs with emoji indicators (🎥, 📺, 🔗, etc.)"

echo ""
echo "🔍 What to look for:"
echo "  - ✅ 'RECEIVED REMOTE TRACK' messages"
echo "  - 📺 'Updated remote streams state' messages"
echo "  - 🎬 'Rendering RemoteVideo' messages"
echo "  - Video elements appearing in the remote videos section"

echo ""
echo "🛠️ Debugging tips:"
echo "  - Check Network tab for WebSocket messages"
echo "  - Look for WebRTC stats in chrome://webrtc-internals/"
echo "  - Ensure both users have camera/microphone permissions"
echo "  - Try refreshing if initial connection fails"

echo ""
echo "🎯 Expected behavior:"
echo "  - Participant count should increase when second user joins"
echo "  - Remote video should appear for each connected user"
echo "  - Both users should see each other's video streams"

echo ""
echo "Press Ctrl+C to exit this script"
echo "Test started at $(date)"

# Keep the script running to show status
while true; do
    sleep 30
    echo "⏰ $(date): Test still running..."
done
