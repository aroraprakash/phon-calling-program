// DOM Elements
const myIdDisplay = document.getElementById('my-id');
const remoteIdInput = document.getElementById('remote-id');
const callBtn = document.getElementById('call-btn');
const endBtn = document.getElementById('end-btn');
const copyBtn = document.getElementById('copy-btn');
const shareBtn = document.getElementById('share-btn');
const statusText = document.getElementById('status');
const localVideo = document.getElementById('local-video');
const remoteVideo = document.getElementById('remote-video');

let peer;
let localStream;
let currentCall;

// Initialize PeerJS
function initPeer() {
    // Generate a clean random ID
    const randomId = 'nex-' + Math.random().toString(36).substr(2, 6);

    peer = new Peer(randomId, {
        debug: 2
    });

    peer.on('open', (id) => {
        myIdDisplay.innerText = id;
        statusText.innerText = "Ready to connect";
    });

    peer.on('call', (call) => {
        statusText.innerText = "Incoming call...";

        // Show answer dialog or just auto-answer for this demo
        navigator.mediaDevices.getUserMedia({ video: true, audio: true })
            .then(stream => {
                localStream = stream;
                localVideo.srcObject = stream;

                call.answer(stream);
                handleCall(call);
            })
            .catch(err => {
                console.error("Failed to get local stream", err);
                statusText.innerText = "Error: Camera access denied";
            });
    });

    peer.on('error', (err) => {
        console.error(err);
        statusText.innerText = `Error: ${err.type}`;
    });
}

// Handle outgoing/incoming call object
function handleCall(call) {
    currentCall = call;

    call.on('stream', (remoteStream) => {
        remoteVideo.srcObject = remoteStream;
        statusText.innerText = "In call";
        showCallUI(true);
    });

    call.on('close', () => {
        endCall();
    });
}

// UI Toggle
function showCallUI(inCall) {
    if (inCall) {
        callBtn.style.display = 'none';
        endBtn.style.display = 'flex';
        endBtn.classList.add('pulse');
    } else {
        callBtn.style.display = 'flex';
        endBtn.style.display = 'none';
        endBtn.classList.remove('pulse');
        statusText.innerText = "Call ended";
    }
}

// Start a call
callBtn.addEventListener('click', () => {
    const remoteId = remoteIdInput.value;
    if (!remoteId) {
        statusText.innerText = "Please enter an ID";
        return;
    }

    statusText.innerText = "Connecting...";

    navigator.mediaDevices.getUserMedia({ video: true, audio: true })
        .then(stream => {
            localStream = stream;
            localVideo.srcObject = stream;

            const call = peer.call(remoteId, stream);
            handleCall(call);
        })
        .catch(err => {
            console.error("Camera error", err);
            statusText.innerText = "Error: Mic/Camera required";
        });
});

// Copy ID functionality
copyBtn.addEventListener('click', () => {
    const id = myIdDisplay.innerText;
    navigator.clipboard.writeText(id).then(() => {
        const originalText = copyBtn.innerHTML;
        copyBtn.innerHTML = 'COPIED! ✅';
        setTimeout(() => {
            copyBtn.innerHTML = originalText;
        }, 2000);
    });
});

// Share on WhatsApp
shareBtn.addEventListener('click', () => {
    const id = myIdDisplay.innerText;
    if (window.location.protocol === 'file:') {
        alert("Warning: You are running this as a local file. The link will only work on YOUR computer. To share with friends, you need to host this online (e.g., on Netlify or Vercel). For now, just send the ID manually!");
    }
    const baseUrl = window.location.href.split('?')[0];
    const url = baseUrl + '?call=' + id;
    const text = `Hey! Join my private video call here: ${url}\nOr use my ID: ${id}`;
    const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(whatsappUrl, '_blank');
});

// Network Status Detection
window.addEventListener('online', updateNetworkStatus);
window.addEventListener('offline', updateNetworkStatus);

function updateNetworkStatus() {
    const badge = document.getElementById('connection-badge');
    if (navigator.onLine) {
        if (window.location.protocol === 'file:') {
            badge.innerText = "LOCAL MODE (Wi-Fi needed)";
            badge.style.background = "#ffa502";
            badge.style.boxShadow = "0 0 10px #ffa50255";
        } else {
            badge.innerText = "LIVE ONLINE";
            badge.style.background = "#2ed573";
            badge.style.boxShadow = "0 0 10px #2ed57355";
        }
    } else {
        badge.innerText = "OFFLINE - NO NETWORK";
        badge.style.background = "#57606f";
        badge.style.boxShadow = "none";
        statusText.innerText = "Disconnected from network. Connect to Wi-Fi to call.";
        statusText.style.color = "#ff4757";
    }
}

// Auto-fill ID from URL if present and AUTO-CALL
window.addEventListener('load', () => {
    updateNetworkStatus(); // Call on load to set initial status
    const urlParams = new URLSearchParams(window.location.search);
    const callId = urlParams.get('call');

    if (callId) {
        remoteIdInput.value = callId;
        statusText.innerText = "Link detected! Auto-connecting...";
        statusText.style.color = "var(--accent-neon)";

        // Wait 2 seconds for PeerJS to initialize, then auto-click the call button
        setTimeout(() => {
            if (peer && peer.open) {
                callBtn.click();
            } else {
                peer.on('open', () => callBtn.click());
            }
        }, 2000);
    }
});

// End call
endBtn.addEventListener('click', endCall);

function endCall() {
    if (currentCall) currentCall.close();
    if (localStream) {
        localStream.getTracks().forEach(track => track.stop());
    }
    remoteVideo.srcObject = null;
    localVideo.srcObject = null;
    showCallUI(false);
}

// Initialize
initPeer();
