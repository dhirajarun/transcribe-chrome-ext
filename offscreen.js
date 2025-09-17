chrome.runtime.onMessage.addListener(async (message) => {
  if (message.target === "offscreen") {
    switch (message.type) {
      case "start-recording":
        startRecording(message.data.streamId, {
          serverUrl: message.data.serverUrl,
          token: message.data.token,
          documentName: message.data.documentName,
        });
        break;
      case "stop-recording":
        stopRecording();
        break;
      default:
        throw new Error("Unrecognized message:", message.type);
    }
  }
});

let audioContext;
let audioWorkletNode;
let websocket;
let mediaStream;

async function startRecording(streamId, option) {
  if (audioContext && audioContext.state === "running") {
    throw new Error("Called startRecording while recording is in progress.");
  }
  const { serverUrl, token, documentName } = option;

  if (!serverUrl || !token) {
    throw new Error("Server URL and token must be provided");
  }

  mediaStream = await navigator.mediaDevices.getUserMedia({
    audio: {
      mandatory: {
        chromeMediaSource: "tab",
        chromeMediaSourceId: streamId,
      },
    },
  });

  // Continue to play the captured audio to the user.
  audioContext = new AudioContext();
  const source = audioContext.createMediaStreamSource(mediaStream);
  source.connect(audioContext.destination);

  // Convert HTTP(S) URL to WebSocket URL if needed
  let baseUrl = serverUrl;
  console.log(baseUrl, " for calling");

  if (baseUrl.startsWith("http")) {
    baseUrl = baseUrl.replace("http", "ws");
  }

  const sampleRate = audioContext.sampleRate;
  const websocketUrl = `${baseUrl}/documents/${documentName}/transcribe/stream?sampleRate=${sampleRate}&token=${token}`;

  websocket = new WebSocket(websocketUrl);
  websocket.binaryType = "arraybuffer";

  websocket.onerror = (error) => {
    console.error("WebSocket error:", error);
  };

  websocket.onclose = (event) => {
    console.log("WebSocket closed:", event.code, event.reason);
  };

  await audioContext.audioWorklet.addModule("./audio-processor.worklet.js");
  audioWorkletNode = new AudioWorkletNode(
    audioContext,
    "audio-stream-processor",
  );

  audioWorkletNode.port.onmessage = (event) => {
    if (event.data.type === "audio-data") {
      // Send PCM data via WebSocket
      if (websocket && websocket.readyState === WebSocket.OPEN) {
        websocket.send(event.data.data);
      }
    }
  };

  websocket.onopen = () => {
    if (audioWorkletNode) {
      audioWorkletNode.port.postMessage({ type: "websocket-ready" });
    }
  };

  // Connect audio processing chain
  source.connect(audioWorkletNode);
  audioWorkletNode.connect(audioContext.destination);

  // Record the current state in the URL
  window.location.hash = "recording";
}

async function stopRecording() {
  // Clean up audio processing
  if (audioWorkletNode) {
    audioWorkletNode.disconnect();
    audioWorkletNode = null;
  }

  // Stop media stream tracks
  if (mediaStream) {
    mediaStream.getTracks().forEach((track) => track.stop());
    mediaStream = null;
  }

  if (audioContext) {
    await audioContext.close();
    audioContext = null;
  }

  // Close WebSocket connection
  if (websocket) {
    websocket.close();
    websocket = null;
  }

  // Update current state in URL
  window.location.hash = "";
}
