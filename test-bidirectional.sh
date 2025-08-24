#!/bin/bash

echo "🎥 Testing Bidirectional Video Calling"
echo "======================================"
echo ""
echo "🔧 FIXES APPLIED:"
echo "  ✅ Both users create offers to each other"
echo "  ✅ Deterministic offer creation logic"
echo "  ✅ Force offer creation after 2 seconds if no streams"
echo "  ✅ Enhanced local stream handling"
echo "  ✅ Better debugging and logging"
echo ""
echo "📋 TEST STEPS:"
echo "1. Open TWO browser windows to http://localhost:3000"
echo "2. Join the SAME room (e.g., 'test-room') in BOTH windows"
echo "3. Allow camera/microphone in BOTH windows"
echo "4. Wait 3-5 seconds for WebRTC handshake"
echo ""
echo "✅ EXPECTED RESULTS:"
echo "  User 1: Should see their own video (left) + User 2's video (right)"
echo "  User 2: Should see their own video (left) + User 1's video (right)"
echo "  Debug info: 'Remote streams count: 1' in BOTH windows"
echo ""
echo "🔍 DEBUGGING:"
echo "  - Check browser console for emoji-tagged logs"
echo "  - Look for: 🚨 Force creating offer for user:"
echo "  - Look for: 🎥 RECEIVED REMOTE TRACK from:"
echo "  - Look for: 📺 Updated remote streams state"
echo ""
echo "🌐 Opening test URLs..."

# Open test URLs
if command -v open &> /dev/null; then
    echo "Opening localhost:3000 in default browser..."
    open "http://localhost:3000"
    sleep 2
    open "http://localhost:3000"
else
    echo "Please manually open TWO windows to: http://localhost:3000"
fi

echo ""
echo "🎯 If videos still don't appear in both windows:"
echo "  1. Check browser console logs (F12)"
echo "  2. Look for WebRTC errors"
echo "  3. Try refreshing both windows"
echo "  4. Ensure both users allow camera/microphone"
echo ""
echo "Test started at $(date)"
