class AudioStreamProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.bufferSize = 4096;
    this.buffer = new Float32Array(this.bufferSize);
    this.bufferIndex = 0;

    // Listen for WebSocket connection from main thread
    this.port.onmessage = (event) => {
      if (event.data.type === "websocket-ready") {
        this.websocketReady = true;
      }
    };
  }

  process(inputs, outputs, parameters) {
    const input = inputs[0];

    // If no input, return but keep processor alive
    if (!input || input.length === 0) {
      return true;
    }

    const inputChannel = input[0];

    // Accumulate samples in buffer
    for (let i = 0; i < inputChannel.length; i++) {
      this.buffer[this.bufferIndex] = inputChannel[i];
      this.bufferIndex++;

      // When buffer is full, convert to PCM and send
      if (this.bufferIndex >= this.bufferSize) {
        this.processBuffer();
        this.bufferIndex = 0;
      }
    }

    return true;
  }

  processBuffer() {
    // Convert Float32Array to 16-bit PCM
    const pcmData = new Int16Array(this.bufferSize);
    for (let i = 0; i < this.bufferSize; i++) {
      // Clamp to [-1, 1] and convert to 16-bit signed integer
      const sample = Math.max(-1, Math.min(1, this.buffer[i]));
      pcmData[i] = sample * 0x7fff;
    }

    // Send PCM data to main thread for WebSocket transmission
    this.port.postMessage({
      type: "audio-data",
      data: pcmData.buffer,
    });
  }
}

registerProcessor("audio-stream-processor", AudioStreamProcessor);
