// Game State
const gameState = {
    score: 0,
    prizes: 0,
    attempts: 5,
    clawPosition: 50, // percentage
    isMoving: false,
    isDropping: false,
    grabbedPrize: null,
    prizeObjects: []
};

// Prize types with different points
const prizeTypes = [
    { emoji: '🧸', points: 10, name: 'Teddy Bear' },
    { emoji: '🎮', points: 15, name: 'Game Controller' },
    { emoji: '🎯', points: 20, name: 'Dartboard' },
    { emoji: '🎪', points: 25, name: 'Circus Ball' },
    { emoji: '🎨', points: 30, name: 'Art Palette' },
    { emoji: '🎭', points: 35, name: 'Theater Mask' },
    { emoji: '🎸', points: 40, name: 'Guitar' },
    { emoji: '👑', points: 50, name: 'Crown' },
    { emoji: '💎', points: 75, name: 'Diamond' },
    { emoji: '🏆', points: 100, name: 'Trophy' }
];

// DOM Elements
const claw = document.getElementById('claw');
const prizeContainer = document.getElementById('prizeContainer');
const collectedPrizes = document.getElementById('collectedPrizes');
const scoreDisplay = document.getElementById('score');
const prizesDisplay = document.getElementById('prizes');
const attemptsDisplay = document.getElementById('attempts');
const leftBtn = document.getElementById('leftBtn');
const rightBtn = document.getElementById('rightBtn');
const dropBtn = document.getElementById('dropBtn');
const resetBtn = document.getElementById('resetBtn');
const messageBox = document.getElementById('messageBox');
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// Initialize Canvas
function initCanvas() {
    canvas.width = canvas.offsetWidth;
    canvas.height = canvas.offsetHeight;
}

// Initialize Game
function initGame() {
    gameState.score = 0;
    gameState.prizes = 0;
    gameState.attempts = 5;
    gameState.clawPosition = 50;
    gameState.isMoving = false;
    gameState.isDropping = false;
    gameState.grabbedPrize = null;
    gameState.prizeObjects = [];
    
    updateDisplay();
    collectedPrizes.innerHTML = '';
    prizeContainer.innerHTML = '';
    
    // Create random prizes
    createPrizes(12);
    
    // Reset claw position
    claw.style.left = '50%';
    claw.classList.remove('dropping', 'grabbing');
}

// Create random prizes
function createPrizes(count) {
    const gameWindow = document.querySelector('.game-window');
    const windowWidth = gameWindow.offsetWidth;
    
    for (let i = 0; i < count; i++) {
        const prizeType = prizeTypes[Math.floor(Math.random() * prizeTypes.length)];
        const prizeElement = document.createElement('div');
        prizeElement.className = 'prize';
        prizeElement.textContent = prizeType.emoji;
        prizeElement.title = `${prizeType.name} - ${prizeType.points} pts`;
        
        // Random position with some spacing
        const left = 10 + (Math.random() * 80); // percentage
        const bottom = 10 + (Math.random() * 30); // pixels from bottom of container
        
        prizeElement.style.left = left + '%';
        prizeElement.style.bottom = bottom + 'px';
        prizeElement.style.animationDelay = (Math.random() * 3) + 's';
        
        prizeContainer.appendChild(prizeElement);
        
        gameState.prizeObjects.push({
            element: prizeElement,
            type: prizeType,
            x: left,
            bottom: bottom,
            grabbed: false
        });
    }
}

// Update displays
function updateDisplay() {
    scoreDisplay.textContent = gameState.score;
    prizesDisplay.textContent = gameState.prizes;
    attemptsDisplay.textContent = gameState.attempts;
    
    // Update button states
    const canPlay = !gameState.isDropping && gameState.attempts > 0;
    leftBtn.disabled = !canPlay;
    rightBtn.disabled = !canPlay;
    dropBtn.disabled = !canPlay;
}

// Move claw left
function moveClaw(direction) {
    if (gameState.isDropping) return;
    
    const moveAmount = 5; // percentage
    
    if (direction === 'left') {
        gameState.clawPosition = Math.max(5, gameState.clawPosition - moveAmount);
    } else if (direction === 'right') {
        gameState.clawPosition = Math.min(95, gameState.clawPosition + moveAmount);
    }
    
    claw.style.left = gameState.clawPosition + '%';
}

// Drop claw
async function dropClaw() {
    if (gameState.isDropping || gameState.attempts <= 0) return;
    
    gameState.isDropping = true;
    gameState.attempts--;
    updateDisplay();
    
    // Start dropping animation
    claw.classList.add('dropping');
    
    // Wait for drop
    await sleep(800);
    
    // Try to grab prize
    const grabbed = tryGrabPrize();
    
    if (grabbed) {
        claw.classList.add('grabbing');
        await sleep(300);
        
        showMessage(`Got ${grabbed.type.name}! +${grabbed.type.points} pts! 🎉`);
        
        // Move prize with claw
        grabbed.element.classList.add('grabbed');
        movePrizeWithClaw(grabbed.element);
    }
    
    // Lift claw back up
    await sleep(500);
    claw.classList.remove('dropping');
    
    if (grabbed) {
        await sleep(500);
        
        // Collect the prize
        gameState.score += grabbed.type.points;
        gameState.prizes++;
        
        // Add to collected display
        const collectedPrize = document.createElement('div');
        collectedPrize.className = 'collected-prize';
        collectedPrize.textContent = grabbed.type.emoji;
        collectedPrize.title = `${grabbed.type.name} - ${grabbed.type.points} pts`;
        collectedPrizes.appendChild(collectedPrize);
        
        // Remove from game
        grabbed.element.remove();
        grabbed.grabbed = true;
        
        claw.classList.remove('grabbing');
        updateDisplay();
    }
    
    gameState.isDropping = false;
    updateDisplay();
    
    // Check game over
    if (gameState.attempts === 0) {
        await sleep(1000);
        endGame();
    }
}

// Try to grab a prize
function tryGrabPrize() {
    const clawRect = claw.getBoundingClientRect();
    const clawCenterX = clawRect.left + clawRect.width / 2;
    const clawBottomY = clawRect.bottom;
    
    let closestPrize = null;
    let closestDistance = Infinity;
    
    for (const prize of gameState.prizeObjects) {
        if (prize.grabbed) continue;
        
        const prizeRect = prize.element.getBoundingClientRect();
        const prizeCenterX = prizeRect.left + prizeRect.width / 2;
        const prizeCenterY = prizeRect.top + prizeRect.height / 2;
        
        const distance = Math.sqrt(
            Math.pow(clawCenterX - prizeCenterX, 2) +
            Math.pow(clawBottomY - prizeCenterY, 2)
        );
        
        // Check if claw is close enough (within 60 pixels)
        if (distance < 60 && distance < closestDistance) {
            closestDistance = distance;
            closestPrize = prize;
        }
    }
    
    // Add some randomness - sometimes the claw slips!
    if (closestPrize && Math.random() > 0.2) { // 80% success rate when positioned well
        return closestPrize;
    }
    
    if (closestPrize) {
        showMessage("So close! The claw slipped! 😢");
    } else {
        showMessage("Missed! Try again! 🎯");
    }
    
    return null;
}

// Move prize with claw
function movePrizeWithClaw(prizeElement) {
    const clawRect = claw.getBoundingClientRect();
    const gameWindow = document.querySelector('.game-window');
    const windowRect = gameWindow.getBoundingClientRect();
    
    const clawX = clawRect.left - windowRect.left;
    const clawY = clawRect.bottom - windowRect.top;
    
    prizeElement.style.position = 'absolute';
    prizeElement.style.left = (clawX - 25) + 'px';
    prizeElement.style.top = (clawY - 25) + 'px';
    prizeElement.style.bottom = 'auto';
}

// Show message
function showMessage(text) {
    messageBox.textContent = text;
    messageBox.classList.remove('hidden');
    
    setTimeout(() => {
        messageBox.classList.add('hidden');
    }, 2000);
}

// End game
function endGame() {
    let message = `Game Over!\n\n`;
    message += `Final Score: ${gameState.score}\n`;
    message += `Prizes Collected: ${gameState.prizes}\n\n`;
    
    if (gameState.prizes === 0) {
        message += `Better luck next time! 🎮`;
    } else if (gameState.prizes < 3) {
        message += `Not bad! Keep practicing! 🎯`;
    } else if (gameState.prizes < 6) {
        message += `Great job! 🌟`;
    } else if (gameState.prizes < 9) {
        message += `Amazing! You're a pro! 🏆`;
    } else {
        message += `PERFECT! CLAW MASTER! 👑`;
    }
    
    messageBox.innerHTML = message.replace(/\n/g, '<br>');
    messageBox.classList.remove('hidden');
    
    setTimeout(() => {
        messageBox.classList.add('hidden');
    }, 5000);
}

// Sleep helper
function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

// Keyboard controls
document.addEventListener('keydown', (e) => {
    if (gameState.isDropping) return;
    
    switch(e.key) {
        case 'ArrowLeft':
            moveClaw('left');
            break;
        case 'ArrowRight':
            moveClaw('right');
            break;
        case ' ':
            e.preventDefault();
            dropClaw();
            break;
    }
});

// Button controls
leftBtn.addEventListener('click', () => moveClaw('left'));
rightBtn.addEventListener('click', () => moveClaw('right'));
dropBtn.addEventListener('click', () => dropClaw());
resetBtn.addEventListener('click', () => {
    initGame();
    showMessage('New Game Started! Good luck! 🍀');
});

// Mouse controls for continuous movement
let moveInterval = null;

leftBtn.addEventListener('mousedown', () => {
    moveInterval = setInterval(() => moveClaw('left'), 50);
});

rightBtn.addEventListener('mousedown', () => {
    moveInterval = setInterval(() => moveClaw('right'), 50);
});

document.addEventListener('mouseup', () => {
    if (moveInterval) {
        clearInterval(moveInterval);
        moveInterval = null;
    }
});

// Touch controls for mobile
leftBtn.addEventListener('touchstart', (e) => {
    e.preventDefault();
    moveInterval = setInterval(() => moveClaw('left'), 50);
});

rightBtn.addEventListener('touchstart', (e) => {
    e.preventDefault();
    moveInterval = setInterval(() => moveClaw('right'), 50);
});

document.addEventListener('touchend', () => {
    if (moveInterval) {
        clearInterval(moveInterval);
        moveInterval = null;
    }
});

// Window resize handler
window.addEventListener('resize', () => {
    initCanvas();
});

// Initialize game on load
window.addEventListener('load', () => {
    initCanvas();
    initGame();
    showMessage('Welcome to Claw Master! 🎮');
});