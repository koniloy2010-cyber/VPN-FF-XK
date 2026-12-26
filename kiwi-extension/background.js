// XKB VPN - Background Service Worker for Kiwi Browser
// Maintains audio session and offscreen document for Free Fire background voice boosting

chrome.runtime.onInstalled.addListener(() => {
  console.log('XKB VPN Free Fire Voice Booster Extension Installed.');
  chrome.storage.local.set({
    boosterActive: false,
    micBoost: 180,
    is30000X: true,
    grrrEnabled: true,
    beatSync: true,
    freefireMode: true
  });
});

async function ensureOffscreenDocument() {
  if (await chrome.offscreen.hasDocument?.()) {
    return;
  }
  await chrome.offscreen.createDocument({
    url: 'offscreen.html',
    reasons: ['AUDIO_PLAYBACK'],
    justification: 'Real-time Free Fire gaming audio processing & Grrr sound generation in background'
  });
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'START_BOOSTER' || message.action === 'STOP_BOOSTER' || message.action === 'UPDATE_CONFIG') {
    ensureOffscreenDocument().then(() => {
      chrome.runtime.sendMessage(message);
      sendResponse({ status: 'ok' });
    }).catch((err) => {
      console.error('Failed to setup offscreen audio:', err);
      sendResponse({ status: 'error', error: err.message });
    });
    return true;
  }
});
