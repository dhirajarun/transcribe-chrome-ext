document.addEventListener("DOMContentLoaded", async () => {
  const serverUrlInput = document.getElementById("serverUrl");
  const tokenInput = document.getElementById("token");
  const saveSettingsBtn = document.getElementById("saveSettings");
  const cancelSettingsBtn = document.getElementById("cancelSettings");
  const status = document.getElementById("status");

  // Load existing settings if any
  await loadExistingSettings();

  async function loadExistingSettings() {
    try {
      const result = await chrome.storage.sync.get(["serverUrl", "token"]);
      if (result.serverUrl) {
        serverUrlInput.value = result.serverUrl;
      }
      if (result.token) {
        tokenInput.value = result.token;
      }
    } catch (error) {
      showStatus("Error loading existing settings", "error");
    }
  }

  // Save settings
  saveSettingsBtn.addEventListener("click", async () => {
    const serverUrl = serverUrlInput.value.trim();
    const token = tokenInput.value.trim();

    if (!serverUrl || !token) {
      showStatus("Please fill in all fields", "error");
      return;
    }

    if (!isValidUrl(serverUrl)) {
      showStatus("Please enter a valid URL", "error");
      return;
    }

    try {
      await chrome.storage.sync.set({
        serverUrl: serverUrl,
        token: token,
      });

      showStatus("Settings saved successfully!", "success");

      // Redirect to home page after a short delay
      setTimeout(() => {
        window.location.href = "home.html";
      }, 1500);
    } catch (error) {
      showStatus("Error saving settings", "error");
    }
  });

  // Cancel settings
  cancelSettingsBtn.addEventListener("click", () => {
    window.location.href = "home.html";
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

  function isValidUrl(string) {
    try {
      new URL(string);
      return true;
    } catch (_) {
      return false;
    }
  }
});
