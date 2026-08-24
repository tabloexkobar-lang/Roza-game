const BONUS_ICONS = {
    syringe: 'assets/images/icons/syringe.png',  // Пока заглушка
};

const icons = [
    'assets/images/icons/dryer.png',
    'assets/images/icons/flacon.png',
    'assets/images/icons/hairbrush.png',
    'assets/images/icons/massager.png',
    'assets/images/icons/mirror.png',
    'assets/images/icons/perfume.png'
];

const particleColors = ['#ff85a2', '#ff4d6d', '#ffb3c1', '#ffffff', '#ffd166', '#70d6ff'];

const width = 7;
let boardState = [];
let activeChar = 'nastya';
let touchStartX = 0, touchStartY = 0, touchStartIndex = null;
let isAnimating = false;
let matchStreak = 0; // Счётчик серии матчей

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
                    // Проверяем, не шприц ли это
                    if (boardState[touchStartIndex] === BONUS_ICONS.syringe) {
                        activateSyringe(touchStartIndex);
                    } else if (boardState[targetIndex] === BONUS_ICONS.syringe) {
                        activateSyringe(targetIndex);
                    } else {
                        swapCells(touchStartIndex, targetIndex);
                    }
                }
            }
            touchStartIndex = null;
        });

        boardEl.appendChild(cell);
    }
}

function hasPossibleMoves() {
    for (let r = 0; r < width; r++) {
        for (let c = 0; c < width; c++) {
            let idx = r * width + c;
            if (c < width - 1) {
                swapInState(idx, idx + 1);
                let hasMatch = checkMatches().length > 0;
                swapInState(idx, idx + 1);
                if (hasMatch) return true;
            }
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

async function activateSyringe(index) {
    isAnimating = true;
    
    // Определяем направление (горизонтально или вертикально)
    const row = Math.floor(index / width);
    const col = index % width;
    
    // Анимация шприца
    const cell = boardEl.children[index];
    const img = cell ? cell.querySelector('img') : null;
    if (img) {
        img.classList.add('syringe-activate');
    }
    
    await delay(400);
    
    // Очищаем ряд или колонну (пока ряд)
    for (let c = 0; c < width; c++) {
        const idx = row * width + c;
        if (idx !== index) {
            const targetCell = boardEl.children[idx];
            if (targetCell) {
                targetCell.classList.add('pop');
                createExplosion(targetCell);
            }
        }
    }
    
    await delay(420);
    
    // Убираем иконки из ряда
    for (let c = 0; c < width; c++) {
        const idx = row * width + c;
        boardState[idx] = null;
    }
    
    renderBoard();
    await delay(150);
    
    // Заполняем сверху
    for (let c = 0; c < width; c++) {
        for (let r = width - 1; r >= 0; r--) {
            if (boardState[r * width + c] === null) {
                for (let k = r - 1; k >= 0; k--) {
                    if (boardState[k * width + c] !== null) {
                        boardState[r * width + c] = boardState[k * width + c];
                        boardState[k * width + c] = null;
                        break;
                    }
                }
            }
        }
    }
    boardState = boardState.map(x => x === null ? getRandomIcon() : x);
    renderBoard();
    
    isAnimating = false;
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
        triggerMiss();
        await animateSwap(i1, i2);
        swapInState(i1, i2);
        renderBoard();
    }
    await checkAndHandleDeadlock();
    isAnimating = false;
}

function checkFourInRow() {
    let fours = [];
    for (let r = 0; r < width; r++) {
        for (let c = 0; c < width - 3; c++) {
            let i1 = r * width + c, i2 = r * width + c + 1, i3 = r * width + c + 2, i4 = r * width + c + 3;
            if (boardState[i1] && boardState[i1] == boardState[i2] && boardState[i1] == boardState[i3] && boardState[i1] == boardState[i4]) {
                fours.push({ indices: [i1, i2, i3, i4], direction: 'horizontal', row: r, col: c });
            }
        }
    }
    for (let c = 0; c < width; c++) {
        for (let r = 0; r < width - 3; r++) {
            let i1 = r * width + c, i2 = (r + 1) * width + c, i3 = (r + 2) * width + c, i4 = (r + 3) * width + c;
            if (boardState[i1] && boardState[i1] == boardState[i2] && boardState[i1] == boardState[i3] && boardState[i1] == boardState[i4]) {
                fours.push({ indices: [i1, i2, i3, i4], direction: 'vertical', row: r, col: c });
            }
        }
    }
    return fours;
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

function createExplosion(cell) {
    // Задержка 180мс: ждем пока иконка максимально "набухнет", и в момент сжатия выдаем взрыв
    setTimeout(() => {
        const flash = document.createElement('div');
        flash.className = 'pop-flash';
        cell.appendChild(flash);
        setTimeout(() => flash.remove(), 300);

        const particleCount = 12; // Больше частиц
        for (let i = 0; i < particleCount; i++) {
            const p = document.createElement('div');
            p.className = 'particle';
            
            const size = Math.floor(Math.random() * 8) + 8; // Крупнее
            const color = particleColors[Math.floor(Math.random() * particleColors.length)];
            
            // Распределяем по кругу со случайным разбросом
            const angle = (Math.PI * 2 * i) / particleCount + (Math.random() * 0.5);
            const distance = Math.floor(Math.random() * 45) + 40; // Дальше летят
            
            const dx = Math.cos(angle) * distance;
            // Добавляем +20 к dy, чтобы имитировать опускание частиц вниз (гравитация)
            const dy = Math.sin(angle) * distance + 20; 

            p.style.width = `${size}px`;
            p.style.height = `${size}px`;
            p.style.backgroundColor = color;
            p.style.color = color; // Для свечения (box-shadow)
            p.style.setProperty('--dx', `${dx}px`);
            p.style.setProperty('--dy', `${dy}px`);
            
            cell.appendChild(p);
            setTimeout(() => p.remove(), 450);
        }
    }, 180);
}

async function processMatches() {
    let matches = checkMatches();
    while (matches.length > 0) {
        // Сохраняем позицию для шприца ДО очистки
        let syringeIndex = null;
        const fours = checkFourInRow();
        if (fours.length > 0) {
            const firstFour = fours[0];
            syringeIndex = firstFour.indices[1]; // Вторая ячейка 4-в-ряд
        }
        
        matches.forEach(idx => {
            const cell = boardEl.children[idx];
            if (cell) {
                cell.classList.add('pop');
                createExplosion(cell);
            }
        });
        
        // Ждем 420мс, чтобы вся красота (набухание + взрыв) успела отработать
        await delay(420);

        // Очищаем матчи
        matches.forEach(idx => {
            if (syringeIndex !== null && idx === syringeIndex) {
                boardState[idx] = BONUS_ICONS.syringe; // Ставим шприц
            } else {
                boardState[idx] = null;
            }
        });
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

let emotionTimeout = null;

function changeEmotion(newEmotion, bubbleText) {
    // Отменяем все предыдущие таймеры
    if (emotionTimeout) {
        clearTimeout(emotionTimeout);
        emotionTimeout = null;
    }
    
    // Сразу показываем новую эмоцию без задержки
    avatarEl.src = `assets/images/characters/${activeChar}_${newEmotion}.png`;
    
    // Добавляем эффект появления
    avatarEl.classList.remove('avatar-pop');
    void avatarEl.offsetWidth; // Перезапуск анимации
    avatarEl.classList.add('avatar-pop');
    
    if (bubbleText) {
        bubbleEl.innerText = bubbleText;
    }
    
    // Убираем анимацию после завершения
    setTimeout(() => {
        avatarEl.classList.remove('avatar-pop');
    }, 600);
}

function triggerJoy() {
    matchStreak++;
    changeEmotion('joy', 'Супер!');
    
    setTimeout(() => {
        changeEmotion('normal', 'Привет!');
    }, 1500);
}

function triggerMiss() {
    matchStreak = 0;
    changeEmotion('discontent', 'Ой...');
    
    setTimeout(() => {
        changeEmotion('normal', 'Привет!');
    }, 2000);
}

function switchLocation(loc, char, bg) {
    activeChar = char;
    sceneEl.style.backgroundImage = `url('${bg}')`;
    avatarEl.src = `assets/images/characters/${char}_normal.png`;
    document.querySelectorAll('.loc-btn').forEach(b => b.classList.toggle('active', b.innerText.toLowerCase().includes(loc.substring(0,3))));
}

initBoard();
