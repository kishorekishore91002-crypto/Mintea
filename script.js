let video = document.getElementById('video-player');

let status = document.getElementById('status');

let participantsList = document.getElementById('participants');

let roomID;

let videoURL = '';

let isGroupHead = true;

let isMicOn = false;

let audioContext;

let audioStream;

let participants = new Map(); // Track participants: ID -> {mic: boolean}

function generateRoomID() {

  return 'room-' + Math.random().toString(36).substr(2, 9);

}

// Get role and room from URL parameters

const urlParams = new URLSearchParams(window.location.search);

roomID = urlParams.get('room') || generateRoomID();

const role = urlParams.get('role');

if (role === 'viewer') isGroupHead = false;

if (!urlParams.get('room')) {

  window.history.pushState({}, '', `${window.location.href.split('?')[0]}?room=${roomID}&role=${isGroupHead ? 'head' : 'viewer'}`);

}

// Simulate participant tracking with local storage

function updateParticipants() {

  const userID = `${roomID}-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`; // Unique ID

  if (!participants.has(userID)) {

    participants.set(userID, { mic: false });

    localStorage.setItem(`participants_${roomID}`, JSON.stringify(Array.from(participants.entries())));

  }

  renderParticipants();

}

function renderParticipants() {

  participantsList.innerHTML = '';

  participants.forEach((data, id) => {

    const li = document.createElement('li');

    li.textContent = `User ${id.slice(-5)} - Mic: ${data.mic ? 'On' : 'Off'} `;

    li.className = data.mic ? 'mic-on' : 'mic-off';

    participantsList.appendChild(li);

  });

}

updateParticipants();

// Event listeners

document.getElementById('fullScreenBtn').addEventListener('click', () => {

  if (video.requestFullscreen) {

    video.requestFullscreen();

  } else if (video.mozRequestFullScreen) {

    video.mozRequestFullScreen();

  } else if (video.webkitRequestFullscreen) {

    video.webkitRequestFullscreen();

  } else if (video.msRequestFullscreen) {

    video.msRequestFullscreen();

  }

});

document.getElementById('uploadBtn').addEventListener('click', () => {

  if (isGroupHead) {

    const input = document.createElement('input');

    input.type = 'file';

    input.accept = 'video/*';

    input.onchange = (e) => {

      const file = e.target.files[0];

      if (file) {

        videoURL = URL.createObjectURL(file);

        video.src = videoURL;

        video.load();

        video.play().catch((err) => {

          console.error('Play error:', err);

          alert('Error playing video. Ensure the file is a valid video format.');

        });

        status.textContent = 'Status: Video playing';

        alert('Video uploaded. Share the link with viewers and provide the video file.');

      }

    };

    input.click();

  } else {

    alert('Only the group head can upload videos.');

  }

});

document.getElementById('whatsappInviteBtn').addEventListener('click', () => {

  const phoneNumber = prompt('Enter friend\'s phone number (with country code, e.g., +1234567890):');

  if (phoneNumber) {

    const message = `Join my movie night! Open this file with the link: file://${window.location.pathname}?room=${roomID}&role=viewer${videoURL ? '&video=uploaded' : ''}. Ask the group head for the video file.`;

    const whatsappURL = `https://api.whatsapp.com/send?phone=${phoneNumber}&text=${encodeURIComponent(message)}`;

    window.open(whatsappURL, '_blank');

  }

});

document.getElementById('toggleMicBtn').addEventListener('click', () => {

  const userID = Array.from(participants.keys())[0]; // Use first ID for simplicity

  if (isMicOn) {

    stopMicrophone(userID);

    document.getElementById('toggleMicBtn').textContent = 'Toggle Microphone';

    isMicOn = false;

  } else {

    startMicrophone(userID);

    document.getElementById('toggleMicBtn').textContent = 'Stop Microphone';

    isMicOn = true;

  }

});

document.getElementById('declineBtn').addEventListener('click', () => {

  const userID = Array.from(participants.keys())[0]; // Use first ID for simplicity

  if (participants.has(userID)) {

    participants.delete(userID);

    stopMicrophone(userID);

    localStorage.setItem(`participants_${roomID}`, JSON.stringify(Array.from(participants.entries())));

    renderParticipants();

    alert('You have declined and left the session.');

    window.close(); // Attempts to close the tab

  }

});

function startMicrophone(userID) {

  if (!audioContext) audioContext = new (window.AudioContext || window.webkitAudioContext)();

  if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {

    navigator.mediaDevices.getUserMedia({ audio: true })

      .then((stream) => {

        audioStream = stream;

        const source = audioContext.createMediaStreamSource(stream);

        const gainNode = audioContext.createGain();

        source.connect(gainNode);

        gainNode.connect(audioContext.destination);

        if (participants.has(userID)) {

          participants.get(userID).mic = true;

          localStorage.setItem(`participants_${roomID}`, JSON.stringify(Array.from(participants.entries())));

          renderParticipants();

        }

        status.textContent = 'Status: Microphone on';

      })

      .catch((err) => {

        console.error('Microphone error:', err);

        alert('Microphone access denied. This may not work in file:// mode. Use a server for full functionality.');

      });

  } else {

    alert('Microphone not supported in this browser or mode.');

  }

}

function stopMicrophone(userID) {

  if (audioStream) {

    audioStream.getTracks().forEach(track => track.stop());

    audioStream = null;

    if (participants.has(userID)) {

      participants.get(userID).mic = false;

      localStorage.setItem(`participants_${roomID}`, JSON.stringify(Array.from(participants.entries())));

      renderParticipants();

    }

    status.textContent = 'Status: Microphone off';

  }

}

// Check if a video was uploaded by the head and apply to viewers

if (!isGroupHead && urlParams.get('video') === 'uploaded') {

  if (!video.src) {

    alert('A video has been uploaded by the group head. Please obtain the video file from them to play it locally.');

  }

}

// Clean up on page unload

window.onbeforeunload = () => {

  if (audioStream) audioStream.getTracks().forEach(track => track.stop());

  const userID = Array.from(participants.keys())[0];

  if (userID) participants.delete(userID);

  localStorage.setItem(`participants_${roomID}`, JSON.stringify(Array.from(participants.entries())));

};