document.addEventListener("DOMContentLoaded", async () => {
  const status = document.getElementById("status");
  const startCaptureBtn = document.getElementById("startCapture");
  const stopCaptureBtn = document.getElementById("stopCapture");
  const openSettingsBtn = document.getElementById("openSettings");
  const documentNameInput = document.getElementById("documentName");

  // Check if settings exist on load, redirect to settings if not
  await checkSettings();

  // Initialize UI based on recording state
  await initializeUI();

  async function checkSettings() {
    try {
      const result = await chrome.storage.sync.get(["serverUrl", "token"]);

      if (!result.serverUrl || !result.token) {
        // No settings, redirect to settings page
        window.location.href = "settings.html";
        return;
      }
    } catch (error) {
      showStatus("Error loading settings", "error");
      setTimeout(() => {
        window.location.href = "settings.html";
      }, 2000);
    }
  }

  async function initializeUI() {
    try {
      const result = await chrome.storage.local.get(["isRecording", "documentName"]);
      const isRecording = result.isRecording || false;

      updateButtonVisibility(isRecording, result.documentName);
    } catch (error) {
      console.error("Error initializing UI:", error);
      // Default to not recording state
      updateButtonVisibility(false);
    }
  }

  function updateButtonVisibility(isRecording, documentName) {
    const documentInputGroup = documentNameInput.parentElement;
    
    if (isRecording) {
      startCaptureBtn.style.display = "none";
      stopCaptureBtn.style.display = "block";
      documentInputGroup.style.display = "none";
      
      // Show document name and status
      showRecordingStatus(documentName || "sample");
    } else {
      startCaptureBtn.style.display = "block";
      stopCaptureBtn.style.display = "none";
      documentInputGroup.style.display = "block";
      
      // Hide recording status
      hideRecordingStatus();
    }
  }

  function showRecordingStatus(documentName) {
    let recordingStatusDiv = document.getElementById("recordingStatus");
    if (!recordingStatusDiv) {
      // Create recording status element
      recordingStatusDiv = document.createElement("div");
      recordingStatusDiv.id = "recordingStatus";
      recordingStatusDiv.style.cssText = `
        margin: 12px 0;
        padding: 12px;
        background-color: #d1fae5;
        color: #065f46;
        border: 1px solid #a7f3d0;
        border-radius: 6px;
        text-align: center;
        font-size: 14px;
        font-weight: 500;
      `;
      
      // Insert after the header
      const header = document.querySelector('.header');
      header.parentNode.insertBefore(recordingStatusDiv, header.nextSibling);
    }
    
    recordingStatusDiv.innerHTML = `
      <div style="margin-bottom: 8px;">📹 Recording: <strong>${documentName}</strong></div>
      <div style="font-size: 12px; color: #059669;">Status: Running</div>
    `;
    recordingStatusDiv.style.display = "block";
  }

  function hideRecordingStatus() {
    const recordingStatusDiv = document.getElementById("recordingStatus");
    if (recordingStatusDiv) {
      recordingStatusDiv.style.display = "none";
    }
  }

  // Open settings page
  openSettingsBtn.addEventListener("click", () => {
    window.location.href = "settings.html";
  });

  // Screen capture functionality
  startCaptureBtn.addEventListener("click", async () => {
    try {
      // Get settings first
      const settings = await chrome.storage.sync.get(["serverUrl", "token"]);

      if (!settings.serverUrl || !settings.token) {
        showStatus("Settings not configured", "error");
        return;
      }

      const [tab] = await chrome.tabs.query({
        active: true,
        currentWindow: true,
      });

      const streamId = await chrome.tabCapture.getMediaStreamId({
        targetTabId: tab.id,
      });

      const documentName = documentNameInput.value.trim() || "sample";

      chrome.runtime.sendMessage({
        type: "start-recording",
        target: "offscreen",
        data: {
          streamId: streamId,
          serverUrl: settings.serverUrl,
          token: settings.token,
          documentName: documentName,
        },
      });

      showStatus("Starting screen capture...", "success");

      // Update recording state and UI
      await chrome.storage.local.set({ isRecording: true, documentName: documentName });
      updateButtonVisibility(true, documentName);
    } catch (error) {
      showStatus("Error starting capture", "error");
    }
  });

  stopCaptureBtn.addEventListener("click", async () => {
    chrome.runtime.sendMessage({
      type: "stop-recording",
      target: "offscreen",
    });

    try {
      showStatus("Stopping screen capture...", "success");

      // Update recording state and UI
      await chrome.storage.local.set({ isRecording: false, documentName: null });
      updateButtonVisibility(false);
      // TODO: Implement stop capture logic
    } catch (error) {
      showStatus("Error stopping capture", "error");
    }
  });

  // Utility functions
  function showStatus(message, type) {
    status.textContent = message;
    status.className = `status ${type}`;
    status.style.display = "block";

    setTimeout(() => {
      status.style.display = "none";
    }, 3000);
  }
});
