// Core Application State
const state = {
    isRunning: false,
    startTime: 0,
    elapsedTime: 0,
    previousElapsedTime: 0,
    laps: [],
    splitMode: false, // false = Lap Mode, true = Split Mode
    theme: 'dark',
    color: 'neon',
    background: 'gradient',
    animationFrame: null,
    pomodoro: false,
    alerts: false,
    clockSize: 3.5,
    streak: 0,
    pomodoroNotified: false
};

// DOM Elements - Display
const timeHh = document.getElementById('time-hh');
const timeMm = document.getElementById('time-mm');
const timeSs = document.getElementById('time-ss');
const timeMs = document.getElementById('time-ms');
const currentLapTime = document.getElementById('current-lap-time');
const progressRingPath = document.querySelector('.progress-ring__path');
const timeDisplay = document.getElementById('time-display');

// DOM Elements - Controls
const btnStartPause = document.getElementById('btn-start-pause');
const lblStartPause = document.getElementById('lbl-start-pause');
const iconStartPause = btnStartPause.querySelector('i');

const btnLapReset = document.getElementById('btn-lap-reset');
const lblLapReset = document.getElementById('lbl-lap-reset');
const iconLapReset = btnLapReset.querySelector('i');

const btnMode = document.getElementById('btn-mode');
const lblMode = document.getElementById('lbl-mode');

// DOM Elements - Tabs/Lists
const tabBtns = document.querySelectorAll('.tab-btn');
const tabContents = document.querySelectorAll('.tab-content');
const lapsList = document.getElementById('laps-list');
const btnClearLaps = document.getElementById('btn-clear-laps');

// Analytics elements
const statBest = document.getElementById('stat-best');
const statWorst = document.getElementById('stat-worst');
const statAvg = document.getElementById('stat-avg');

// DOM Elements - Settings
const btnSettings = document.getElementById('settings-btn');
const settingsModal = document.getElementById('settings-modal');
const btnCloseModal = document.querySelector('.close-modal');
const themeToggle = document.getElementById('theme-toggle');
const colorBtns = document.querySelectorAll('.color-btn');
const bgSelector = document.getElementById('bg-selector');
const fontSizeSlider = document.getElementById('font-size-slider');
const pomodoroToggle = document.getElementById('pomodoro-toggle');
const alertsToggle = document.getElementById('alerts-toggle');
const btnExportCsv = document.getElementById('btn-export-csv');
const btnExportTxt = document.getElementById('btn-export-txt');
const btnShare = document.getElementById('btn-share');
const btnCopy = document.getElementById('btn-copy');

// Metrics
const streakCounter = document.getElementById('streak-counter');

// UI Formatting Utilities
function padStart(num, length = 2) {
    return String(Math.floor(num)).padStart(length, '0');
}

function formatTime(ms) {
    const totalSeconds = ms / 1000;
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = Math.floor(totalSeconds % 60);
    const milliseconds = Math.floor(ms % 1000);

    return {
        hh: padStart(hours),
        mm: padStart(minutes),
        ss: padStart(seconds),
        ms: '.' + padStart(milliseconds, 3)
    };
}

function formatString(ms) {
    const t = formatTime(ms);
    return `${t.hh === '00' ? '' : t.hh + ':'}${t.mm}:${t.ss}${t.ms}`;
}

// Update DOM time display
function updateDisplay(ms) {
    const t = formatTime(ms);
    timeHh.textContent = t.hh;
    timeMm.textContent = t.mm;
    timeSs.textContent = t.ss;
    timeMs.textContent = t.ms;

    // Update Progress Ring (1 minute = 1 full circle)
    // Circumference is approx 816.8 (2 * pi * r=130)
    const circumference = 816.8;
    const secondsInMinute = (ms % 60000) / 60000; 
    const offset = circumference - (secondsInMinute * circumference);
    progressRingPath.style.strokeDashoffset = offset;

    // Update current lap
    if (state.isRunning || state.elapsedTime > 0) {
        const currentLapStartTime = state.laps.length > 0 ? state.laps[state.laps.length - 1].totalTime : 0;
        const currentLapDuration = ms - currentLapStartTime;
        currentLapTime.textContent = `Lap ${state.laps.length + 1}: ${formatString(currentLapDuration)}`;
    } else {
        currentLapTime.textContent = `Lap 1: 00:00:00.000`;
    }

    // Smart Alerts (Every Minute)
    if (state.alerts && state.isRunning) {
        const currentSecs = Math.floor(ms / 1000);
        const prevSecs = Math.floor((ms - 50) / 1000); // Check what it was roughly a frame ago
        if (currentSecs > prevSecs && currentSecs % 60 === 0 && currentSecs > 0) {
            triggerAlert();
        }
    }

    // Pomodoro (25 Min Alert)
    if (state.pomodoro && state.isRunning) {
        if (ms >= 25 * 60 * 1000 && !state.pomodoroNotified) {
            state.pomodoroNotified = true;
            triggerAlert();
            showToast('Pomodoro Focus Session Complete! Time for a break.');
        }
    }
}

// Visual/Vibration Alert
function triggerAlert() {
    document.body.classList.add('flash-alert');
    if ('vibrate' in navigator) navigator.vibrate([200, 100, 200]);
    setTimeout(() => {
        document.body.classList.remove('flash-alert');
    }, 500);
}

// Timer Loop
function timerLoop(timestamp) {
    if (!state.isRunning) return;
    
    state.elapsedTime = state.previousElapsedTime + (performance.now() - state.startTime);
    updateDisplay(state.elapsedTime);
    
    state.animationFrame = requestAnimationFrame(timerLoop);
}

// Controls Logic
function toggleStartPause() {
    if (state.isRunning) {
        // Pause
        state.isRunning = false;
        state.previousElapsedTime = state.elapsedTime;
        cancelAnimationFrame(state.animationFrame);
        
        btnStartPause.classList.remove('running');
        iconStartPause.classList.replace('fa-pause', 'fa-play');
        lblStartPause.textContent = 'Resume';
        btnLapReset.classList.add('can-reset');
        iconLapReset.classList.replace('fa-flag', 'fa-rotate-left');
        lblLapReset.textContent = 'Reset';
        timeDisplay.classList.add('paused');
    } else {
        // Start
        state.isRunning = true;
        state.startTime = performance.now();
        state.animationFrame = requestAnimationFrame(timerLoop);
        
        btnStartPause.classList.add('running');
        iconStartPause.classList.replace('fa-play', 'fa-pause');
        lblStartPause.textContent = 'Pause';
        
        iconLapReset.classList.replace('fa-rotate-left', 'fa-flag');
        lblLapReset.textContent = 'Lap';
        timeDisplay.classList.remove('paused');
    }
}

function handleLapReset() {
    if (state.isRunning) {
        // Record Lap
        recordLap();
    } else if (state.elapsedTime > 0) {
        // Reset
        resetTimer();
    }
}

function recordLap() {
    const totalTime = state.elapsedTime;
    const previousLapTime = state.laps.length > 0 ? state.laps[state.laps.length - 1].totalTime : 0;
    const lapDuration = totalTime - previousLapTime;
    
    state.laps.push({
        id: Date.now(),
        number: state.laps.length + 1,
        lapTime: lapDuration,
        totalTime: totalTime,
        label: 'Lap'
    });
    
    // Streaks
    state.streak++;
    streakCounter.textContent = `🔥 ${state.streak}`;

    updateLapsList();
    autoSave();
    showToast(`Lap ${state.laps.length} recorded`);
}

function deleteLap(index) {
    state.laps.splice(index, 1);
    // Recalculate lap numbers? usually laps are immutable in real life, 
    // but requirements say "Delete individual laps".
    // We'll just re-number them for consistency
    state.laps.forEach((lap, i) => lap.number = i + 1);
    updateLapsList();
    autoSave();
}

function updateLapsList() {
    if (state.laps.length === 0) {
        lapsList.innerHTML = '<div class="empty-state">No laps recorded yet</div>';
        return;
    }

    // Find fastest/slowest
    let minTime = Infinity;
    let maxTime = -Infinity;
    if (state.laps.length > 1) { // Only highlight if more than 1 lap
        state.laps.forEach(lap => {
            if (lap.lapTime < minTime) minTime = lap.lapTime;
            if (lap.lapTime > maxTime) maxTime = lap.lapTime;
        });
    }

    lapsList.innerHTML = '';
    // Reverse order so newest is at top
    [...state.laps].reverse().forEach((lap, i) => {
        const originalIndex = state.laps.length - 1 - i;
        const lapEl = document.createElement('div');
        lapEl.className = 'lap-item';
        if (state.laps.length > 1) {
            if (lap.lapTime === minTime) lapEl.classList.add('fastest');
            if (lap.lapTime === maxTime) lapEl.classList.add('slowest');
        }

        const formattedLap = formatString(lap.lapTime);
        const formattedTotal = formatString(lap.totalTime);
        
        let displayMain = state.splitMode ? formattedTotal : formattedLap;
        let displaySub = state.splitMode ? formattedLap : formattedTotal;
        let labelDisplay = lap.label || 'Lap';

        lapEl.innerHTML = `
            <span>Lap ${lap.number}</span>
            <span class="lap-label" data-index="${originalIndex}" title="Click to rename">${labelDisplay}</span>
            <span>${displayMain}</span>
            <span style="font-size: 0.8em; color: var(--text-muted);">${displaySub}</span>
            <span class="lap-del" data-index="${originalIndex}"><i class="fa-solid fa-xmark"></i></span>
        `;
        lapsList.appendChild(lapEl);
    });

    // Add event listeners to delete buttons
    document.querySelectorAll('.lap-del').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const idx = parseInt(e.currentTarget.getAttribute('data-index'));
            deleteLap(idx);
        });
    });

    // Add event listeners to labels
    document.querySelectorAll('.lap-label').forEach(lbl => {
        lbl.addEventListener('click', (e) => {
            const idx = parseInt(e.currentTarget.getAttribute('data-index'));
            const newLabel = prompt('Enter a label for this lap:', state.laps[idx].label);
            if (newLabel !== null) {
                state.laps[idx].label = newLabel || 'Lap';
                updateLapsList();
                autoSave();
            }
        });
    });

    updateAnalytics();
}

function updateAnalytics() {
    if (state.laps.length === 0) {
        statBest.textContent = '--:--:--.---';
        statWorst.textContent = '--:--:--.---';
        statAvg.textContent = '--:--:--.---';
        return;
    }

    let minTime = state.laps[0].lapTime;
    let maxTime = state.laps[0].lapTime;
    let totalTime = 0;

    state.laps.forEach(lap => {
        if (lap.lapTime < minTime) minTime = lap.lapTime;
        if (lap.lapTime > maxTime) maxTime = lap.lapTime;
        totalTime += lap.lapTime;
    });

    statBest.textContent = formatString(minTime);
    statWorst.textContent = formatString(maxTime);
    statAvg.textContent = formatString(totalTime / state.laps.length);
}

function resetTimer() {
    state.isRunning = false;
    state.elapsedTime = 0;
    state.previousElapsedTime = 0;
    state.laps = [];
    state.pomodoroNotified = false;
    cancelAnimationFrame(state.animationFrame);
    
    updateDisplay(0);
    updateLapsList();
    
    btnStartPause.classList.remove('running');
    iconStartPause.classList.replace('fa-pause', 'fa-play');
    lblStartPause.textContent = 'Start';
    iconLapReset.classList.replace('fa-rotate-left', 'fa-flag');
    lblLapReset.textContent = 'Lap';
    timeDisplay.classList.remove('paused');
    
    autoSave();
    showToast('Timer reset');
}

function toggleMode() {
    state.splitMode = !state.splitMode;
    lblMode.textContent = state.splitMode ? 'Split Mode' : 'Lap Mode';
    updateLapsList(); // Re-render lap list with new view
    showToast(state.splitMode ? 'Split Mode Active' : 'Lap Mode Active');
}

// Event Listeners
btnStartPause.addEventListener('click', toggleStartPause);
btnLapReset.addEventListener('click', handleLapReset);
btnMode.addEventListener('click', toggleMode);
btnClearLaps.addEventListener('click', () => {
    if(confirm('Are you sure you want to clear all laps?')) {
        state.laps = [];
        updateLapsList();
        autoSave();
    }
});

// Tabs
tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        // Remove active class
        tabBtns.forEach(b => b.classList.remove('active'));
        tabContents.forEach(c => c.classList.remove('active'));
        // Add active class
        btn.classList.add('active');
        document.getElementById(btn.getAttribute('data-target')).classList.add('active');
    });
});

// Settings & Theming 
function applyTheme() {
    document.body.className = `theme-${state.theme} color-${state.color} bg-${state.background}`;
    themeToggle.checked = state.theme === 'light';
    document.getElementById('theme-label').textContent = state.theme === 'dark' ? 'Dark' : 'Light';
    
    colorBtns.forEach(btn => {
        if (btn.getAttribute('data-color') === state.color) btn.classList.add('active');
        else btn.classList.remove('active');
    });
    
    bgSelector.value = state.background;
    
    pomodoroToggle.checked = state.pomodoro;
    alertsToggle.checked = state.alerts;
    fontSizeSlider.value = state.clockSize || 3.5;
    
    // Custom font size
    document.documentElement.style.setProperty('--clock-size', `${state.clockSize}rem`);
    if(timeDisplay) timeDisplay.style.fontSize = `${state.clockSize}rem`;
    
    streakCounter.textContent = `🔥 ${state.streak || 0}`;
}

btnSettings.addEventListener('click', () => settingsModal.classList.add('active'));
btnCloseModal.addEventListener('click', () => settingsModal.classList.remove('active'));
settingsModal.addEventListener('click', (e) => {
    if (e.target === settingsModal) settingsModal.classList.remove('active');
});

themeToggle.addEventListener('change', (e) => {
    state.theme = e.target.checked ? 'light' : 'dark';
    applyTheme();
    autoSave();
});

colorBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
        state.color = e.target.getAttribute('data-color');
        applyTheme();
        autoSave();
    });
});

bgSelector.addEventListener('change', (e) => {
    state.background = e.target.value;
    applyTheme();
    autoSave();
});

fontSizeSlider.addEventListener('input', (e) => {
    state.clockSize = e.target.value;
    applyTheme();
    autoSave();
});

pomodoroToggle.addEventListener('change', (e) => {
    state.pomodoro = e.target.checked;
    autoSave();
});

alertsToggle.addEventListener('change', (e) => {
    state.alerts = e.target.checked;
    autoSave();
});

// Export & Share Logic
function generateDataString(format = 'csv') {
    if (state.laps.length === 0) return 'No laps recorded.';
    
    if (format === 'csv') {
        let str = 'Lap Number,Label,Lap Time,Total Time\n';
        state.laps.forEach(l => {
            str += `${l.number},${l.label},${formatString(l.lapTime)},${formatString(l.totalTime)}\n`;
        });
        return str;
    } else {
        let str = '--- ProTimer Session ---\n';
        str += `Date: ${new Date().toLocaleString()}\n`;
        str += `Total Laps: ${state.laps.length}\n\n`;
        state.laps.forEach(l => {
            str += `Lap ${l.number} [${l.label}]: ${formatString(l.lapTime)} (Total: ${formatString(l.totalTime)})\n`;
        });
        return str;
    }
}

function downloadFile(content, fileName, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

btnExportCsv.addEventListener('click', () => {
    if(state.laps.length === 0) return showToast('No data to export');
    downloadFile(generateDataString('csv'), 'protimer_data.csv', 'text/csv');
    showToast('Exported CSV');
});

btnExportTxt.addEventListener('click', () => {
    if(state.laps.length === 0) return showToast('No data to export');
    downloadFile(generateDataString('txt'), 'protimer_data.txt', 'text/plain');
    showToast('Exported TXT');
});

btnCopy.addEventListener('click', () => {
    if(state.laps.length === 0) return showToast('No data to copy');
    navigator.clipboard.writeText(generateDataString('txt')).then(() => {
        showToast('Copied to clipboard');
    });
});

btnShare.addEventListener('click', () => {
    if(state.laps.length === 0) return showToast('No data to share');
    const txt = generateDataString('txt');
    if (navigator.share) {
        navigator.share({
            title: 'ProTimer Session',
            text: txt,
        }).catch(err => console.error('Error sharing', err));
    } else {
        navigator.clipboard.writeText(txt).then(() => {
            showToast('Share not supported. Copied to clipboard instead!');
        });
    }
});

// Keyboard Controls
document.addEventListener('keydown', (e) => {
    // Prevent default actions for spacebar to avoid page scroll if needed
    if (e.code === 'Space' && e.target.tagName !== 'BUTTON') {
        e.preventDefault();
        toggleStartPause();
    } else if (e.key.toLowerCase() === 'l') {
        if (state.isRunning) recordLap();
    } else if (e.key.toLowerCase() === 'r') {
        if (!state.isRunning && state.elapsedTime > 0) resetTimer();
    } else if (e.key.toLowerCase() === 's') {
        toggleMode();
    }
});

// Touch / Double Tap handling for reset
let lastTap = 0;
document.querySelector('.main-display').addEventListener('touchend', (e) => {
    const currentTime = new Date().getTime();
    const tapLength = currentTime - lastTap;
    if (tapLength < 500 && tapLength > 0) {
        if (!state.isRunning && state.elapsedTime > 0) resetTimer();
    }
    lastTap = currentTime;
});

// Auto-Save / LocalStorage
function autoSave() {
    const dataToSave = {
        theme: state.theme,
        color: state.color,
        background: state.background,
        laps: state.laps,
        elapsedTime: state.elapsedTime,
        pomodoro: state.pomodoro,
        alerts: state.alerts,
        clockSize: state.clockSize,
        streak: state.streak
        // we won't try to automatically resume the "running" state over refresh perfectly
        // we just save the accumulated time
    };
    localStorage.setItem('stopwatchState', JSON.stringify(dataToSave));
}

function loadState() {
    const saved = localStorage.getItem('stopwatchState');
    if (saved) {
        try {
            const parsed = JSON.parse(saved);
            state.theme = parsed.theme || 'dark';
            state.color = parsed.color || 'neon';
            state.background = parsed.background || 'gradient';
            state.laps = parsed.laps || [];
            state.pomodoro = !!parsed.pomodoro;
            state.alerts = !!parsed.alerts;
            state.clockSize = parsed.clockSize || 3.5;
            state.streak = parsed.streak || 0;
            
            // If there's saved time but it's not running
            if (parsed.elapsedTime && parsed.elapsedTime > 0) {
                state.elapsedTime = parsed.elapsedTime;
                state.previousElapsedTime = parsed.elapsedTime;
                updateDisplay(state.elapsedTime);
                btnLapReset.classList.add('can-reset');
                iconLapReset.classList.replace('fa-flag', 'fa-rotate-left');
                lblLapReset.textContent = 'Reset';
                timeHh.textContent = formatTime(state.elapsedTime).hh;
                // other updateDisplay sets it, but just to make sure UI is up
            }
            updateLapsList();
        } catch (e) {
            console.error('Failed to parse local storage', e);
        }
    }
    applyTheme();
    updateDisplay(state.elapsedTime);
}

// Toast
function showToast(message) {
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = message;
    document.getElementById('toast-container').appendChild(toast);
    setTimeout(() => {
        if (toast.parentNode) toast.parentNode.removeChild(toast);
    }, 3000);
}

// Init
window.addEventListener('DOMContentLoaded', () => {
    loadState();
});
