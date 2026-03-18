class Game2048 {
    constructor() {
        this.size = 4;
        this.grid = [];
        this.score = 0;
        this.best = localStorage.getItem('best2048') || 0;
        this.tileContainer = document.querySelector('.tile-container');
        this.scoreElement = document.getElementById('score');
        this.bestElement = document.getElementById('best');
        this.messageContainer = document.querySelector('.game-message');
        this.won = false;
        this.over = false;
        
        this.init();
        this.setupEventListeners();
    }
    
    init() {
        this.grid = this.emptyGrid();
        this.score = 0;
        this.won = false;
        this.over = false;
        this.updateScore();
        this.hideMessage();
        
        this.addRandomTile();
        this.addRandomTile();
        this.updateDisplay();
    }
    
    emptyGrid() {
        const grid = [];
        for (let i = 0; i < this.size; i++) {
            grid[i] = [];
            for (let j = 0; j < this.size; j++) {
                grid[i][j] = 0;
            }
        }
        return grid;
    }
    
    addRandomTile() {
        const emptyCells = [];
        for (let i = 0; i < this.size; i++) {
            for (let j = 0; j < this.size; j++) {
                if (this.grid[i][j] === 0) {
                    emptyCells.push({x: i, y: j});
                }
            }
        }
        
        if (emptyCells.length > 0) {
            const randomCell = emptyCells[Math.floor(Math.random() * emptyCells.length)];
            this.grid[randomCell.x][randomCell.y] = Math.random() < 0.9 ? 2 : 4;
            return randomCell;
        }
        return null;
    }
    
    updateDisplay() {
        this.tileContainer.innerHTML = '';
        
        for (let i = 0; i < this.size; i++) {
            for (let j = 0; j < this.size; j++) {
                if (this.grid[i][j] !== 0) {
                    this.createTile(i, j, this.grid[i][j]);
                }
            }
        }
    }
    
    createTile(row, col, value) {
        const tile = document.createElement('div');
        tile.className = `tile tile-${value}`;
        tile.textContent = value;
        tile.style.left = `${col * 121.25 + 15}px`;
        tile.style.top = `${row * 121.25 + 15}px`;
        tile.classList.add('tile-new');
        this.tileContainer.appendChild(tile);
        
        setTimeout(() => {
            tile.classList.remove('tile-new');
        }, 200);
    }
    
    move(direction) {
        if (this.over || this.won) return false;
        
        const previousGrid = this.grid.map(row => [...row]);
        let moved = false;
        
        switch(direction) {
            case 'left':
                moved = this.moveLeft();
                break;
            case 'right':
                moved = this.moveRight();
                break;
            case 'up':
                moved = this.moveUp();
                break;
            case 'down':
                moved = this.moveDown();
                break;
        }
        
        if (moved) {
            const newTile = this.addRandomTile();
            this.updateDisplay();
            
            if (newTile) {
                setTimeout(() => {
                    const tile = document.createElement('div');
                    tile.className = `tile tile-${this.grid[newTile.x][newTile.y]}`;
                    tile.textContent = this.grid[newTile.x][newTile.y];
                    tile.style.left = `${newTile.y * 121.25 + 15}px`;
                    tile.style.top = `${newTile.x * 121.25 + 15}px`;
                    tile.classList.add('tile-new');
                    this.tileContainer.appendChild(tile);
                    
                    setTimeout(() => {
                        tile.classList.remove('tile-new');
                    }, 200);
                }, 100);
            }
            
            this.updateScore();
            
            if (this.checkWin()) {
                this.won = true;
                this.showMessage('You win!', 'game-won');
            } else if (this.checkGameOver()) {
                this.over = true;
                this.showMessage('Game over!', 'game-over');
            }
        }
        
        return moved;
    }
    
    moveLeft() {
        let moved = false;
        for (let i = 0; i < this.size; i++) {
            const row = this.grid[i].filter(val => val !== 0);
            const merged = this.mergeRow(row);
            const newRow = merged.concat(Array(this.size - merged.length).fill(0));
            
            if (JSON.stringify(this.grid[i]) !== JSON.stringify(newRow)) {
                moved = true;
            }
            this.grid[i] = newRow;
        }
        return moved;
    }
    
    moveRight() {
        let moved = false;
        for (let i = 0; i < this.size; i++) {
            const row = this.grid[i].filter(val => val !== 0);
            const merged = this.mergeRow(row.reverse()).reverse();
            const newRow = Array(this.size - merged.length).fill(0).concat(merged);
            
            if (JSON.stringify(this.grid[i]) !== JSON.stringify(newRow)) {
                moved = true;
            }
            this.grid[i] = newRow;
        }
        return moved;
    }
    
    moveUp() {
        let moved = false;
        for (let j = 0; j < this.size; j++) {
            const column = [];
            for (let i = 0; i < this.size; i++) {
                if (this.grid[i][j] !== 0) {
                    column.push(this.grid[i][j]);
                }
            }
            const merged = this.mergeRow(column);
            const newColumn = merged.concat(Array(this.size - merged.length).fill(0));
            
            for (let i = 0; i < this.size; i++) {
                if (this.grid[i][j] !== newColumn[i]) {
                    moved = true;
                }
                this.grid[i][j] = newColumn[i];
            }
        }
        return moved;
    }
    
    moveDown() {
        let moved = false;
        for (let j = 0; j < this.size; j++) {
            const column = [];
            for (let i = 0; i < this.size; i++) {
                if (this.grid[i][j] !== 0) {
                    column.push(this.grid[i][j]);
                }
            }
            const merged = this.mergeRow(column.reverse()).reverse();
            const newColumn = Array(this.size - merged.length).fill(0).concat(merged);
            
            for (let i = 0; i < this.size; i++) {
                if (this.grid[i][j] !== newColumn[i]) {
                    moved = true;
                }
                this.grid[i][j] = newColumn[i];
            }
        }
        return moved;
    }
    
    mergeRow(row) {
        const merged = [];
        let i = 0;
        
        while (i < row.length) {
            if (i < row.length - 1 && row[i] === row[i + 1]) {
                merged.push(row[i] * 2);
                this.score += row[i] * 2;
                i += 2;
            } else {
                merged.push(row[i]);
                i++;
            }
        }
        
        return merged;
    }
    
    checkWin() {
        for (let i = 0; i < this.size; i++) {
            for (let j = 0; j < this.size; j++) {
                if (this.grid[i][j] === 2048) {
                    return true;
                }
            }
        }
        return false;
    }
    
    checkGameOver() {
        for (let i = 0; i < this.size; i++) {
            for (let j = 0; j < this.size; j++) {
                if (this.grid[i][j] === 0) {
                    return false;
                }
                
                if (i < this.size - 1 && this.grid[i][j] === this.grid[i + 1][j]) {
                    return false;
                }
                
                if (j < this.size - 1 && this.grid[i][j] === this.grid[i][j + 1]) {
                    return false;
                }
            }
        }
        return true;
    }
    
    updateScore() {
        this.scoreElement.textContent = this.score;
        if (this.score > this.best) {
            this.best = this.score;
            this.bestElement.textContent = this.best;
            localStorage.setItem('best2048', this.best);
        }
        this.bestElement.textContent = this.best;
    }
    
    showMessage(text, className) {
        this.messageContainer.querySelector('p').textContent = text;
        this.messageContainer.className = `game-message ${className}`;
        this.messageContainer.style.display = 'block';
    }
    
    hideMessage() {
        this.messageContainer.style.display = 'none';
    }
    
    setupEventListeners() {
        document.addEventListener('keydown', (e) => {
            if (e.key === 'ArrowLeft') {
                e.preventDefault();
                this.move('left');
            } else if (e.key === 'ArrowRight') {
                e.preventDefault();
                this.move('right');
            } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                this.move('up');
            } else if (e.key === 'ArrowDown') {
                e.preventDefault();
                this.move('down');
            }
        });
        
        const restartButton = document.querySelector('.restart-button');
        const retryButton = document.querySelector('.retry-button');
        
        restartButton.addEventListener('click', () => {
            this.init();
        });
        
        retryButton.addEventListener('click', () => {
            this.init();
        });
        
        this.setupTouchControls();
    }
    
    setupTouchControls() {
        let startX, startY;
        const gameContainer = document.querySelector('.game-container');
        
        gameContainer.addEventListener('touchstart', (e) => {
            startX = e.touches[0].clientX;
            startY = e.touches[0].clientY;
        });
        
        gameContainer.addEventListener('touchend', (e) => {
            if (!startX || !startY) return;
            
            const endX = e.changedTouches[0].clientX;
            const endY = e.changedTouches[0].clientY;
            
            const diffX = endX - startX;
            const diffY = endY - startY;
            
            if (Math.abs(diffX) > Math.abs(diffY)) {
                if (diffX > 0) {
                    this.move('right');
                } else {
                    this.move('left');
                }
            } else {
                if (diffY > 0) {
                    this.move('down');
                } else {
                    this.move('up');
                }
            }
            
            startX = null;
            startY = null;
        });
    }
}

document.addEventListener('DOMContentLoaded', () => {
    new Game2048();
});
