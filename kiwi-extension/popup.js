// XKB VPN Extension Popup Logic
let isRunning = false;
let micBoost = 180;
let grrrOn = true;
let beatOn = true;
let mode30000 = true;

document.addEventListener('DOMContentLoaded', async () => {
  const startBtn = document.getElementById('startBtn');
  const statusBadge = document.getElementById('statusBadge');
  const boostSlider = document.getElementById('boostSlider');
  const boostVal = document.getElementById('boostVal');
  const grrrBtn = document.getElementById('grrrBtn');
  const beatBtn = document.getElementById('beatBtn');
  const mode30000Btn = document.getElementById('mode30000Btn');
  const ffMode = document.getElementById('ffMode');

  // Load saved state
  const data = await chrome.storage.local.get(['boosterActive', 'micBoost', 'grrrEnabled', 'beatSync', 'is30000X']);
  if (data.boosterActive) {
    isRunning = true;
    updateUI();
  }
  if (data.micBoost) {
    micBoost = data.micBoost;
    boostSlider.value = micBoost;
    boostVal.innerText = `${micBoost} / 300`;
  }

  function updateUI() {
    if (isRunning) {
      startBtn.classList.add('active');
      startBtn.querySelector('.btn-text').innerText = 'BOOSTER RUNNING';
      startBtn.querySelector('.btn-sub').innerText = 'ACTIVE IN FREE FIRE';
      statusBadge.innerText = 'ONLINE • HD BOOST';
      statusBadge.classList.add('live');
    } else {
      startBtn.classList.remove('active');
      startBtn.querySelector('.btn-text').innerText = 'START BOOSTER';
      startBtn.querySelector('.btn-sub').innerText = 'FOR FREE FIRE';
      statusBadge.innerText = 'STANDBY';
      statusBadge.classList.remove('live');
    }
  }

  startBtn.addEventListener('click', () => {
    isRunning = !isRunning;
    chrome.storage.local.set({ boosterActive: isRunning });
    chrome.runtime.sendMessage({
      action: isRunning ? 'START_BOOSTER' : 'STOP_BOOSTER',
      micBoost: micBoost
    });
    updateUI();
  });

  boostSlider.addEventListener('input', (e) => {
    micBoost = parseInt(e.target.value, 10);
    boostVal.innerText = `${micBoost} / 300`;
    chrome.storage.local.set({ micBoost });
    chrome.runtime.sendMessage({
      action: 'UPDATE_CONFIG',
      micBoost: micBoost
    });
  });

  grrrBtn.addEventListener('click', () => {
    grrrOn = !grrrOn;
    grrrBtn.classList.toggle('active', grrrOn);
    grrrBtn.innerText = grrrOn ? 'Grrr Bass ON' : 'Grrr Bass OFF';
    chrome.runtime.sendMessage({
      action: 'UPDATE_CONFIG',
      grrrGain: grrrOn ? 0.7 : 0.0
    });
  });

  beatBtn.addEventListener('click', () => {
    beatOn = !beatOn;
    beatBtn.classList.toggle('active', beatOn);
    beatBtn.innerText = beatOn ? '808 Beat ON' : '808 Beat OFF';
  });

  mode30000Btn.addEventListener('click', () => {
    mode30000 = !mode30000;
    mode30000Btn.classList.toggle('active', mode30000);
    mode30000Btn.innerText = mode30000 ? '30,000X ON' : '30,000X OFF';
  });
});
