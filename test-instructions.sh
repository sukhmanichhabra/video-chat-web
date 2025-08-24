#!/bin/bash

echo "🧪 Multi-User Video Call Test Script"
echo "======================================"

echo ""
echo "📋 Test Instructions:"
echo "1. Open http://localhost:3000 in TWO different browser windows"
echo "2. In BOTH windows:"
echo "   - Enter name: 'Alice' (first window) and 'Bob' (second window)"
echo "   - Enter SAME room ID: 'test123'"
echo "   - Click Join Room"
echo ""
echo "3. Expected Results:"
echo "   ✅ Both users should see each other in the 'Connected Users' list"
echo "   ✅ Participant count should show 1 (other users) in both windows"
echo "   ✅ Server logs should show both users in the same room"
echo ""

echo "🖥️  Opening browser windows for testing..."
echo "Window 1: http://localhost:3000"
echo "Window 2: http://localhost:3000"
echo ""

echo "🔍 Watch the server logs below for real-time connection status:"
echo "=============================================================="
