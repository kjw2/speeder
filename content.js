// content.js

const maxAttempts = 20; // Try for 10 seconds (20 * 500ms)
let attempts = 0;

// This function contains all the logic that should run once the player is found.
function initializePlayerControls(playerAPI, videoElement) {
    console.log('Hacker.com Speeder: Player found! Initializing controls...');

    const buttonContainer = document.createElement('div'); // Define container in a higher scope

    // --- Helper function to display speed ---
    function displaySpeed(speed) {
        // Use buttonContainer as a stable parent for the indicator if it's in fullscreen
        const container = document.fullscreenElement || (playerAPI ? document.body : videoElement.parentNode);
        let speedIndicator = container.querySelector('.gemini-speed-indicator');
        if (!speedIndicator) {
            speedIndicator = document.createElement('div');
            speedIndicator.className = 'gemini-speed-indicator';
            Object.assign(speedIndicator.style, {
                position: 'absolute', top: '20px', left: '20px', color: 'white',
                backgroundColor: 'rgba(0, 0, 0, 0.7)', padding: '5px 10px', fontSize: '16px',
                borderRadius: '5px', zIndex: '2147483647', pointerEvents: 'none', transition: 'opacity 0.5s',
            });
            if (window.getComputedStyle(container).position === 'static') {
                container.style.position = 'relative';
            }
            container.appendChild(speedIndicator);
        }
        speedIndicator.textContent = `${speed.toFixed(1)}x`;
        speedIndicator.style.opacity = '1';
        if (speedIndicator.timer) clearTimeout(speedIndicator.timer);
        speedIndicator.timer = setTimeout(() => { speedIndicator.style.opacity = '0'; }, 1500);
    }

    // --- Toggle state for 2x speed ---
    let isDoubleSpeed = false;

    // --- Spacebar hold state ---
    let isSpaceHeld = false;
    let isSpaceSpeedActive = false; // Whether 2x speed is actually activated
    let speedBeforeSpaceHold = 1.0;
    let spaceHoldTimer = null;
    const SPACE_HOLD_DELAY = 1000; // 1 second delay before activating 2x speed

    // --- Function to get current speed ---
    function getCurrentSpeed() {
        if (playerAPI && typeof playerAPI.getPlaybackRate === 'function') {
            return playerAPI.getPlaybackRate();
        }
        if (videoElement) {
            return videoElement.playbackRate;
        }
        return 1.0;
    }

    // --- Main function to adjust speed ---
    function adjustPlaybackSpeed(amount) {
        let newRate;
        if (playerAPI && typeof playerAPI.getPlaybackRate === 'function' && typeof playerAPI.setPlaybackRate === 'function') {
            const currentRate = playerAPI.getPlaybackRate();
            newRate = Math.round((currentRate + amount) * 10) / 10;
            if (newRate >= 0.1 && newRate <= 16) {
                playerAPI.setPlaybackRate(newRate);
                console.log(`StarPlayer API: Set playback rate to ${newRate}`);
                displaySpeed(newRate);
            }
            return;
        }
        if (videoElement) {
            newRate = videoElement.playbackRate + amount;
            newRate = Math.round(newRate * 10) / 10;
            if (newRate >= 0.1 && newRate <= 16) {
                videoElement.playbackRate = newRate;
                console.log(`Fallback to <video>: Set playback rate to ${newRate}`);
                displaySpeed(newRate);
            }
        }
    }

    // --- Function to set specific speed ---
    function setPlaybackSpeed(speed) {
        if (playerAPI && typeof playerAPI.setPlaybackRate === 'function') {
            playerAPI.setPlaybackRate(speed);
            console.log(`StarPlayer API: Set playback rate to ${speed}`);
            displaySpeed(speed);
            return;
        }
        if (videoElement) {
            videoElement.playbackRate = speed;
            console.log(`Fallback to <video>: Set playback rate to ${speed}`);
            displaySpeed(speed);
        }
    }

    // --- Toggle 2x speed function ---
    function toggleDoubleSpeed() {
        if (isDoubleSpeed) {
            setPlaybackSpeed(1.0);
            isDoubleSpeed = false;
        } else {
            setPlaybackSpeed(2.0);
            isDoubleSpeed = true;
        }
    }

    // --- Create and style buttons ---
    Object.assign(buttonContainer.style, {
        position: 'fixed', top: '10px', right: '10px',
        zIndex: '2147483647', display: 'flex', flexDirection: 'column', gap: '5px'
    });
    const createButton = (text, title, onClick) => {
        const button = document.createElement('button');
        button.textContent = text;
        button.title = title;
        Object.assign(button.style, {
            fontSize: '16px', width: '50px', height: '40px',
            border: '1px solid #ccc', background: '#fff', cursor: 'pointer'
        });
        button.addEventListener('click', (e) => { e.stopPropagation(); onClick(); });
        return button;
    };
    const plusOneButton = createButton('+1.0', 'Increase Speed (+1.0x)', () => adjustPlaybackSpeed(1.0));
    const plusPointOneButton = createButton('+0.1', 'Increase Speed (+0.1x)', () => adjustPlaybackSpeed(0.1));
    const minusPointOneButton = createButton('-0.1', 'Decrease Speed (-0.1x)', () => adjustPlaybackSpeed(-0.1));
    const minusOneButton = createButton('-1.0', 'Decrease Speed (-1.0x)', () => adjustPlaybackSpeed(-1.0));

    buttonContainer.appendChild(plusOneButton);
    buttonContainer.appendChild(plusPointOneButton);
    buttonContainer.appendChild(minusPointOneButton);
    buttonContainer.appendChild(minusOneButton);
    document.body.appendChild(buttonContainer);

    // --- Fullscreen change handler ---
    document.addEventListener('fullscreenchange', () => {
        if (document.fullscreenElement) {
            // Entered fullscreen, move buttons into the fullscreen element
            console.log('Entered fullscreen, moving buttons...');
            document.fullscreenElement.appendChild(buttonContainer);
        } else {
            // Exited fullscreen, move buttons back to the body
            console.log('Exited fullscreen, moving buttons back...');
            document.body.appendChild(buttonContainer);
        }
    });

    // --- Keyboard shortcut handler ---
    document.addEventListener('keydown', (event) => {
        // Ignore shortcuts if the user is typing in an input field.
        if (event.target.tagName === 'INPUT' || event.target.tagName === 'TEXTAREA' || event.target.isContentEditable) {
            return;
        }

        let handled = false;

        // Check for z/Z/ㅋ key to toggle 2x speed
        if (event.key === 'z' || event.key === 'Z' || event.key === 'ㅋ') {
            toggleDoubleSpeed();
            handled = true;
        }

        // Spacebar: short press = play/pause, long hold (1s+) = 2x speed
        if (event.code === 'Space') {
            if (!isSpaceHeld) {
                isSpaceHeld = true;
                speedBeforeSpaceHold = getCurrentSpeed();

                // Start timer - after 1 second, activate 2x speed
                spaceHoldTimer = setTimeout(() => {
                    isSpaceSpeedActive = true;
                    setPlaybackSpeed(2.0);
                }, SPACE_HOLD_DELAY);
            }
            // Block default and propagation while holding
            event.preventDefault();
            event.stopImmediatePropagation();
            return;
        }

        switch (event.code) {
            case 'NumpadAdd':
                adjustPlaybackSpeed(1.0);
                handled = true;
                break;
            case 'NumpadSubtract':
                adjustPlaybackSpeed(-1.0);
                handled = true;
                break;
        }

        if (handled) {
            // Prevent the browser's default action for this key press.
            event.preventDefault();
            event.stopPropagation();
        }
    }, true); // Use capture phase to intercept before other listeners

    // --- Keyboard keyup handler for spacebar release ---
    document.addEventListener('keyup', (event) => {
        // Ignore if the user is typing in an input field.
        if (event.target.tagName === 'INPUT' || event.target.tagName === 'TEXTAREA' || event.target.isContentEditable) {
            return;
        }

        // Spacebar release
        if (event.code === 'Space' && isSpaceHeld) {
            isSpaceHeld = false;

            // Clear the timer if it hasn't fired yet
            if (spaceHoldTimer) {
                clearTimeout(spaceHoldTimer);
                spaceHoldTimer = null;
            }

            if (isSpaceSpeedActive) {
                // Was in 2x speed mode - restore original speed
                isSpaceSpeedActive = false;
                setPlaybackSpeed(speedBeforeSpaceHold);
                event.preventDefault();
                event.stopImmediatePropagation();
            } else {
                // Short press - trigger play/pause by simulating click on video
                if (videoElement) {
                    if (videoElement.paused) {
                        videoElement.play();
                    } else {
                        videoElement.pause();
                    }
                } else if (playerAPI && typeof playerAPI.togglePlay === 'function') {
                    playerAPI.togglePlay();
                }
            }
        }
    }, true); // Use capture phase to intercept before other listeners
}

// --- Polling mechanism to find the player ---
const initInterval = setInterval(() => {
    const playerAPI = window.player;
    const videoElement = document.querySelector('video');

    attempts++;
    console.log(`Hacker.com Speeder: Searching for player (Attempt ${attempts})...`);

    if (playerAPI || videoElement) {
        // Player found, clear the interval and run the main logic.
        clearInterval(initInterval);
        initializePlayerControls(playerAPI, videoElement);
    } else if (attempts >= maxAttempts) {
        // Stop trying after max attempts.
        clearInterval(initInterval);
        console.log('Hacker.com Speeder: Player not found after multiple attempts.');
    }
}, 500); // Check every 500ms

