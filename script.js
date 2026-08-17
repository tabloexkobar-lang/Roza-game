const icons = [
    'assets/images/icons/dryer.png',
    'assets/images/icons/flacon.png',
    'assets/images/icons/hairbrush.png',
    'assets/images/icons/massager.png',
    'assets/images/icons/mirror.png',
    'assets/images/icons/perfume.png'
];

const width = 5;
let boardState = [];
let activeChar = 'nastya';
let touchStartX = 0, touchStartY = 0, touchStartIndex = null;
let isAnimating = false;

const boardEl = document.getElementById('board');
const avatarEl = document.getElementById('avatar');
const sceneEl = document.getElementById('scene');
const bubbleEl = document.getElementById('bubble');

function getRandomIcon() { return icons[Math.floor(Math.random() * icons.length)]; }
function delay(ms) { return new Promise(resolve => setTimeout(resolve, ms)); }

function initBoard() {
    generateValidBoard();
    renderBoard();
}

function generateValidBoard() {
    do {
        boardState = Array.from({ length: width * width }, getRandomIcon);
    } while (checkMatches().length > 0 || !hasPossibleMoves());
}

function renderBoard() {
    boardEl.innerHTML = '';
    for (let i = 0; i < width * width; i++) {
        const cell = document.createElement('div');
        cell.className = 'cell';
        if (boardState[i]) {
            const img = document.createElement('img');
            img.src = boardState[i];
            cell.appendChild(img);
        }
        
        cell.addEventListener('touchstart', (e) => {
            if (isAnimating) return;
            touchStartX = e.touches[0].clientX;
            touchStartY = e.touches[0].clientY;
            touchStartIndex = i;
        });

        cell.addEventListener('touchend', (e) => {
            if (touchStartIndex === null || isAnimating) return;
            const deltaX = e.changedTouches[0].clientX - touchStartX;
            const deltaY = e.changedTouches[0].clientY - touchStartY;
            
            if (Math.abs(deltaX) > 25 || Math.abs(deltaY) > 25) {
                let targetIndex = touchStartIndex;
                if (Math.abs(deltaX) > Math.abs(deltaY)) {
                    targetIndex = deltaX > 0 ? touchStartIndex + 1 : touchStartIndex - 1;
                    if (Math.floor(targetIndex / width) !== Math.floor(touchStartIndex / width)) targetIndex = touchStartIndex;
                } else {
                    targetIndex = deltaY > 0 ? touchStartIndex + width : touchStartIndex - width;
                }
                
                if (targetIndex >= 0 && targetIndex < width * width && targetIndex !== touchStartIndex) {
                    swapCells(touchStartIndex, targetIndex);
                }
            }
            touchStartIndex = null;
        });

        boardEl.appendChild(cell);
    }
}

// Проверка наличия хотя бы одного возможного хода
function hasPossibleMoves() {
    for (let r = 0; r < width; r++) {
        for (let c = 0; c < width; c++) {
            let idx = r * width + c;
            
            // Проверка обмена вправо
            if (c < width - 1) {
                swapInState(idx, idx + 1);
                let hasMatch = checkMatches().length > 0;
                swapInState(idx, idx + 1);
                if (hasMatch) return true;
            }
            
            // Проверка обмена вниз
            if (r < width - 1) {
                swapInState(idx, idx + width);
                let hasMatch = checkMatches().length > 0;
                swapInState(idx, idx + width);
                if (hasMatch) return true;
            }
        }
    }
    return false;
}

function swapInState(i1, i2) {
    const temp = boardState[i1];
    boardState[i1] = boardState[i2];
    boardState[i2] = temp;
}

async function animateSwap(i1, i2) {
    const cell1 = boardEl.children[i1];
    const cell2 = boardEl.children[i2];
    const img1 = cell1 ? cell1.querySelector('img') : null;
    const img2 = cell2 ? cell2.querySelector('img') : null;

    if (!img1 || !img2) return;

    const rect1 = cell1.getBoundingClientRect();
    const rect2 = cell2.getBoundingClientRect();

    const dx = rect2.left - rect1.left;
    const dy = rect2.top - rect1.top;

    img1.style.zIndex = '100';
    img2.style.zIndex = '100';

    img1.style.transition = 'transform 0.25s ease-in-out';
    img2.style.transition = 'transform 0.25s ease-in-out';

    img1.style.transform = `translate(${dx}px, ${dy}px)`;
    img2.style.transform = `translate(${-dx}px, ${-dy}px)`;

    await delay(260);

    img1.style.transition = '';
    img2.style.transition = '';
    img1.style.transform = '';
    img2.style.transform = '';
    img1.style.zIndex = '';
    img2.style.zIndex = '';
}

async function swapCells(i1, i2) {
    isAnimating = true;
    
    await animateSwap(i1, i2);

    swapInState(i1, i2);
    renderBoard();

    const matches = checkMatches();
    if (matches.length > 0) {
        triggerJoy();
        await processMatches();
    } else {
        await animateSwap(i1, i2);
        swapInState(i1, i2);
        renderBoard();
    }
    
    await checkAndHandleDeadlock();
    isAnimating = false;
}

function checkMatches() {
    let matched = new Set();
    for (let r = 0; r < width; r++) {
        for (let c = 0; c < width - 2; c++) {
            let i1 = r*width+c, i2 = r*width+c+1, i3 = r*width+c+2;
            if (boardState[i1] && boardState[i1] == boardState[i2] && boardState[i1] == boardState[i3]) {
                matched.add(i1); matched.add(i2); matched.add(i3);
            }
        }
    }
    for (let c = 0; c < width; c++) {
        for (let r = 0; r < width - 2; r++) {
            let i1 = r*width+c, i2 = (r+1)*width+c, i3 = (r+2)*width+c;
            if (boardState[i1] && boardState[i1] == boardState[i2] && boardState[i1] == boardState[i3]) {
                matched.add(i1); matched.add(i2); matched.add(i3);
            }
        }
    }
    return Array.from(matched);
}

async function processMatches() {
    let matches = checkMatches();
    while (matches.length > 0) {
        matches.forEach(idx => {
            if (boardEl.children[idx]) boardEl.children[idx].classList.add('pop');
        });
        await delay(250);

        matches.forEach(idx => boardState[idx] = null);
        renderBoard();
        await delay(150);
        
        for (let c = 0; c < width; c++) {
            for (let r = width - 1; r >= 0; r--) {
                if (boardState[r*width+c] === null) {
                    for (let k = r - 1; k >= 0; k--) {
                        if (boardState[k*width+c] !== null) {
                            boardState[r*width+c] = boardState[k*width+c];
                            boardState[k*width+c] = null;
                            break;
                        }
                    }
                }
            }
        }
        boardState = boardState.map(x => x === null ? getRandomIcon() : x);
        renderBoard();
        await delay(200);
        matches = checkMatches();
    }
}

async function checkAndHandleDeadlock() {
    if (!hasPossibleMoves()) {
        bubbleEl.innerText = 'Нет ходов! Перемешиваем...';
        await delay(800);
        generateValidBoard();
        renderBoard();
        bubbleEl.innerText = 'Привет!';
    }
}

function triggerJoy() {
    avatarEl.src = `assets/images/characters/${activeChar}_joy.png`;
    bubbleEl.innerText = 'Отлично!';
    setTimeout(() => {
        avatarEl.src = `assets/images/characters/${activeChar}_normal.png`;
        bubbleEl.innerText = 'Привет!';
    }, 1000);
}

function switchLocation(loc, char, bg) {
    activeChar = char;
    sceneEl.style.backgroundImage = `url('${bg}')`;
    avatarEl.src = `assets/images/characters/${char}_normal.png`;
    document.querySelectorAll('.loc-btn').forEach(b => b.classList.toggle('active', b.innerText.toLowerCase().includes(loc.substring(0,3))));
}

initBoard();
