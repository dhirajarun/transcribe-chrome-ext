document.addEventListener("DOMContentLoaded", async () => {
  try {
    const result = await chrome.storage.sync.get(["serverUrl", "token"]);

    if (result.serverUrl && result.token) {
      // Settings exist, redirect to home page
      window.location.href = "home.html";
    } else {
      // No settings, redirect to settings page
      window.location.href = "settings.html";
    }
  } catch (error) {
    // If there's an error, default to settings page
    window.location.href = "settings.html";
  }
});
