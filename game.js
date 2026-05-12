// ============================================
// 像素格斗 - 双人对战游戏
// ============================================

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
const W = canvas.width;
const H = canvas.height;

// Game State
let gameState = 'menu'; // menu, playing, roundEnd, gameOver
let gameMode = 'normal'; // normal, items
let roundTimer = 60;
let timerInterval = null;
let particles = [];
let projectiles = [];
let items = [];
let itemSpawnTimer = 0;

// Constants
const GRAVITY = 0.6;
const GROUND_Y = H - 60;
const MOVE_SPEED = 4;
const JUMP_FORCE = -13;
const ATTACK_DAMAGE = 8;
const BLOCK_REDUCTION = 0.8;

// ============================================
// PIXEL ART RENDERER
// ============================================
const PixelArt = {
    drawCharacter(x, y, player, state, frame, facing) {
        ctx.save();
        if (facing === -1) {
            ctx.translate(x + 40, y);
            ctx.scale(-1, 1);
            ctx.translate(-x, -y);
        }
        
        const colors = player === 1 
            ? { body: '#e94560', dark: '#a33', light: '#ff6b8a', skin: '#ffcc99' }
            : { body: '#4361ee', dark: '#2a4', light: '#6b8aff', skin: '#ffcc99' };
        
        const bob = state === 'idle' ? Math.sin(Date.now() / 300) * 2 : 0;
        const ay = y + bob;
        
        // Shadow
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.fillRect(x + 10, GROUND_Y + 2, 20, 6);
        
        if (state === 'block') {
            this.drawBlockPose(x, ay, colors);
        } else if (state === 'attack') {
            this.drawAttackPose(x, ay, colors, frame);
        } else if (state === 'hit') {
            this.drawHitPose(x, ay, colors);
        } else {
            this.drawIdlePose(x, ay, colors, state, frame);
        }
        
        ctx.restore();
    },
    
    drawIdlePose(x, y, c, state, frame) {
        // Legs
        const legAnim = state === 'run' ? Math.sin(Date.now() / 100) * 4 : 0;
        ctx.fillStyle = c.dark;
        ctx.fillRect(x + 12, y + 32, 6, 14 + legAnim);
        ctx.fillRect(x + 22, y + 32, 6, 14 - legAnim);
        
        // Boots
        ctx.fillStyle = '#333';
        ctx.fillRect(x + 10, y + 44 + Math.max(0, legAnim), 8, 4);
        ctx.fillRect(x + 20, y + 44 - Math.min(0, legAnim), 8, 4);
        
        // Body
        ctx.fillStyle = c.body;
        ctx.fillRect(x + 10, y + 16, 20, 18);
        ctx.fillStyle = c.light;
        ctx.fillRect(x + 14, y + 18, 4, 4);
        
        // Arms
        ctx.fillStyle = c.skin;
        ctx.fillRect(x + 4, y + 18, 6, 12);
        ctx.fillRect(x + 30, y + 18, 6, 12);
        
        // Head
        ctx.fillStyle = c.skin;
        ctx.fillRect(x + 12, y + 2, 16, 14);
        
        // Eyes
        ctx.fillStyle = '#000';
        ctx.fillRect(x + 16, y + 7, 3, 3);
        ctx.fillRect(x + 23, y + 7, 3, 3);
        
        // Hair
        ctx.fillStyle = c.dark;
        ctx.fillRect(x + 10, y, 20, 5);
        ctx.fillRect(x + 10, y + 2, 4, 8);
    },
    
    drawAttackPose(x, y, c, frame) {
        // Legs
        ctx.fillStyle = c.dark;
        ctx.fillRect(x + 12, y + 32, 6, 14);
        ctx.fillRect(x + 22, y + 32, 6, 14);
        
        // Boots
        ctx.fillStyle = '#333';
        ctx.fillRect(x + 10, y + 44, 8, 4);
        ctx.fillRect(x + 20, y + 44, 8, 4);
        
        // Body - leaning forward
        ctx.fillStyle = c.body;
        ctx.fillRect(x + 12, y + 16, 20, 18);
        
        // Attack arm extended
        ctx.fillStyle = c.skin;
        ctx.fillRect(x + 4, y + 18, 6, 12);
        ctx.fillRect(x + 32, y + 14, 16, 6); // Punching arm
        
        // Fist effect
        if (frame < 5) {
            ctx.fillStyle = '#ffcc00';
            ctx.fillRect(x + 46, y + 12, 8, 10);
            ctx.fillStyle = '#ff6600';
            ctx.fillRect(x + 48, y + 14, 4, 6);
        }
        
        // Head
        ctx.fillStyle = c.skin;
        ctx.fillRect(x + 14, y + 2, 16, 14);
        ctx.fillStyle = '#000';
        ctx.fillRect(x + 18, y + 7, 3, 3);
        ctx.fillRect(x + 25, y + 7, 3, 3);
        ctx.fillStyle = c.dark;
        ctx.fillRect(x + 12, y, 20, 5);
    },
    
    drawBlockPose(x, y, c) {
        // Legs
        ctx.fillStyle = c.dark;
        ctx.fillRect(x + 14, y + 34, 6, 12);
        ctx.fillRect(x + 22, y + 34, 6, 12);
        
        // Boots
        ctx.fillStyle = '#333';
        ctx.fillRect(x + 12, y + 44, 8, 4);
        ctx.fillRect(x + 20, y + 44, 8, 4);
        
        // Body - crouching slightly
        ctx.fillStyle = c.body;
        ctx.fillRect(x + 10, y + 18, 22, 16);
        
        // Arms crossed in front (shield)
        ctx.fillStyle = '#aaa';
        ctx.fillRect(x + 8, y + 14, 6, 20);
        ctx.fillRect(x + 28, y + 14, 6, 20);
        
        // Shield glow
        ctx.fillStyle = 'rgba(100,200,255,0.3)';
        ctx.fillRect(x + 4, y + 10, 34, 28);
        
        // Head
        ctx.fillStyle = c.skin;
        ctx.fillRect(x + 12, y + 4, 16, 14);
        ctx.fillStyle = '#000';
        ctx.fillRect(x + 16, y + 9, 3, 3);
        ctx.fillRect(x + 23, y + 9, 3, 3);
        ctx.fillStyle = c.dark;
        ctx.fillRect(x + 10, y + 2, 20, 5);
    },
    
    drawHitPose(x, y, c) {
        // Stagger back
        ctx.fillStyle = c.dark;
        ctx.fillRect(x + 14, y + 34, 6, 12);
        ctx.fillRect(x + 22, y + 34, 6, 12);
        
        ctx.fillStyle = c.body;
        ctx.fillRect(x + 8, y + 18, 20, 16);
        
        ctx.fillStyle = c.skin;
        ctx.fillRect(x + 2, y + 22, 6, 10);
        ctx.fillRect(x + 28, y + 22, 6, 10);
        
        // Head tilted back
        ctx.fillStyle = c.skin;
        ctx.fillRect(x + 10, y + 4, 16, 14);
        ctx.fillStyle = '#000';
        ctx.fillRect(x + 14, y + 8, 2, 4); // X eyes
        ctx.fillRect(x + 22, y + 8, 2, 4);
        ctx.fillStyle = c.dark;
        ctx.fillRect(x + 8, y + 2, 20, 5);
        
        // Pain stars
        ctx.fillStyle = '#ffcc00';
        ctx.fillRect(x + 30, y, 4, 4);
        ctx.fillRect(x + 36, y + 6, 3, 3);
    }
};

// ============================================
// PLAYER CLASS
// ============================================
class Player {
    constructor(id, x) {
        this.id = id;
        this.x = x;
        this.y = GROUND_Y - 48;
        this.vx = 0;
        this.vy = 0;
        this.width = 40;
        this.height = 48;
        this.hp = 100;
        this.maxHp = 100;
        this.facing = id === 1 ? 1 : -1;
        this.state = 'idle'; // idle, run, jump, attack, block, hit
        this.stateTimer = 0;
        this.animFrame = 0;
        this.grounded = true;
        this.isBlocking = false;
        this.attackHit = false;
        
        // Skills: fireball, ice, lightning
        this.skills = [
            { name: '火球', cooldown: 0, maxCd: 180, damage: 20, color: '#ff4400' },
            { name: '冰冻', cooldown: 0, maxCd: 240, damage: 12, color: '#00ccff' },
            { name: '闪电', cooldown: 0, maxCd: 300, damage: 30, color: '#ffcc00' }
        ];
        
        // Buffs
        this.frozen = 0;
        this.speedBuff = 0;
        this.shieldBuff = 0;
        this.damageBuff = 0;
    }
    
    reset(x) {
        this.x = x;
        this.y = GROUND_Y - 48;
        this.vx = 0;
        this.vy = 0;
        this.hp = 100;
        this.state = 'idle';
        this.stateTimer = 0;
        this.grounded = true;
        this.isBlocking = false;
        this.frozen = 0;
        this.speedBuff = 0;
        this.shieldBuff = 0;
        this.damageBuff = 0;
        this.skills.forEach(s => s.cooldown = 0);
    }
    
    update() {
        // Reduce cooldowns
        this.skills.forEach(s => { if (s.cooldown > 0) s.cooldown--; });
        
        // Reduce buffs
        if (this.frozen > 0) this.frozen--;
        if (this.speedBuff > 0) this.speedBuff--;
        if (this.shieldBuff > 0) this.shieldBuff--;
        if (this.damageBuff > 0) this.damageBuff--;
        
        // Frozen - can't move
        if (this.frozen > 0) {
            this.vy += GRAVITY;
            this.y += this.vy;
            if (this.y >= GROUND_Y - this.height) {
                this.y = GROUND_Y - this.height;
                this.vy = 0;
                this.grounded = true;
            }
            return;
        }
        
        // State timer
        if (this.stateTimer > 0) {
            this.stateTimer--;
            if (this.stateTimer === 0) {
                this.state = 'idle';
                this.attackHit = false;
            }
        }
        
        // Physics
        const speed = MOVE_SPEED * (this.speedBuff > 0 ? 1.5 : 1);
        this.x += this.vx * speed;
        this.vy += GRAVITY;
        this.y += this.vy;
        
        // Ground collision
        if (this.y >= GROUND_Y - this.height) {
            this.y = GROUND_Y - this.height;
            this.vy = 0;
            this.grounded = true;
        }
        
        // Wall bounds
        if (this.x < 0) this.x = 0;
        if (this.x > W - this.width) this.x = W - this.width;
        
        // Animation frame
        this.animFrame++;
    }
    
    move(dir) {
        if (this.state === 'attack' || this.state === 'hit') return;
        this.vx = dir;
        if (dir !== 0) {
            this.facing = dir;
            if (this.state !== 'jump' && !this.isBlocking) this.state = 'run';
        } else {
            if (this.state === 'run') this.state = 'idle';
        }
    }
    
    jump() {
        if (!this.grounded || this.state === 'attack' || this.state === 'hit') return;
        this.vy = JUMP_FORCE;
        this.grounded = false;
        this.state = 'jump';
        spawnParticles(this.x + 20, this.y + 48, '#888', 5);
    }
    
    attack(opponent) {
        if (this.state === 'attack' || this.state === 'hit') return;
        this.state = 'attack';
        this.stateTimer = 15;
        this.attackHit = false;
        
        // Check hit
        const attackRange = 55;
        const dx = this.facing === 1 
            ? (opponent.x - (this.x + this.width))
            : (this.x - (opponent.x + opponent.width));
        const dy = Math.abs((this.y + this.height/2) - (opponent.y + opponent.height/2));
        
        if (dx < attackRange && dx > -20 && dy < 40) {
            let dmg = ATTACK_DAMAGE + (this.damageBuff > 0 ? 5 : 0);
            if (opponent.isBlocking) {
                dmg *= (1 - BLOCK_REDUCTION);
                spawnParticles(opponent.x + 20, opponent.y + 20, '#88f', 8);
            } else {
                opponent.state = 'hit';
                opponent.stateTimer = 12;
                opponent.vx = 0;
                spawnParticles(opponent.x + 20, opponent.y + 20, '#f44', 10);
            }
            if (opponent.shieldBuff > 0) dmg *= 0.5;
            opponent.hp = Math.max(0, opponent.hp - dmg);
            this.attackHit = true;
        }
    }
    
    block(active) {
        if (this.state === 'attack' || this.state === 'hit') return;
        this.isBlocking = active;
        if (active) {
            this.state = 'block';
            this.vx = 0;
        } else if (this.state === 'block') {
            this.state = 'idle';
        }
    }
    
    useSkill(index, opponent) {
        const skill = this.skills[index];
        if (!skill || skill.cooldown > 0) return;
        if (this.state === 'hit') return;
        
        skill.cooldown = skill.maxCd;
        
        if (index === 0) {
            // Fireball - projectile
            projectiles.push({
                x: this.x + (this.facing === 1 ? this.width : -10),
                y: this.y + 20,
                vx: this.facing * 7,
                vy: 0,
                owner: this.id,
                damage: skill.damage + (this.damageBuff > 0 ? 8 : 0),
                color: skill.color,
                size: 12,
                life: 80,
                type: 'fireball'
            });
            spawnParticles(this.x + 20, this.y + 20, '#ff4400', 6);
        } else if (index === 1) {
            // Ice - freeze opponent if in range
            const dist = Math.abs(this.x - opponent.x);
            if (dist < 200) {
                opponent.frozen = 90; // 1.5 seconds
                opponent.hp = Math.max(0, opponent.hp - skill.damage);
                spawnParticles(opponent.x + 20, opponent.y + 20, '#00ccff', 15);
                // Ice crystal effect
                for (let i = 0; i < 8; i++) {
                    particles.push({
                        x: opponent.x + Math.random() * 40,
                        y: opponent.y + Math.random() * 48,
                        vx: (Math.random() - 0.5) * 2,
                        vy: -Math.random() * 3,
                        life: 40,
                        color: '#00eeff',
                        size: 4 + Math.random() * 4
                    });
                }
            } else {
                // Missed - refund half cooldown
                skill.cooldown = Math.floor(skill.maxCd / 2);
            }
        } else if (index === 2) {
            // Lightning - instant strike
            const dist = Math.abs(this.x - opponent.x);
            if (dist < 250) {
                let dmg = skill.damage + (this.damageBuff > 0 ? 10 : 0);
                if (opponent.isBlocking) dmg *= 0.3;
                if (opponent.shieldBuff > 0) dmg *= 0.5;
                opponent.hp = Math.max(0, opponent.hp - dmg);
                opponent.state = 'hit';
                opponent.stateTimer = 20;
                
                // Lightning visual
                for (let i = 0; i < 12; i++) {
                    particles.push({
                        x: opponent.x + 20 + (Math.random()-0.5)*20,
                        y: opponent.y - 50 + i * 10,
                        vx: (Math.random()-0.5) * 4,
                        vy: Math.random() * 2,
                        life: 20 + Math.random()*10,
                        color: i % 2 === 0 ? '#ffcc00' : '#ffffff',
                        size: 3 + Math.random() * 5
                    });
                }
            } else {
                skill.cooldown = Math.floor(skill.maxCd / 2);
            }
        }
    }
    
    draw() {
        // Frozen overlay
        if (this.frozen > 0) {
            ctx.fillStyle = 'rgba(0, 200, 255, 0.3)';
            ctx.fillRect(this.x - 2, this.y - 2, this.width + 4, this.height + 4);
        }
        
        // Shield buff glow
        if (this.shieldBuff > 0) {
            ctx.strokeStyle = 'rgba(100, 255, 100, 0.5)';
            ctx.lineWidth = 2;
            ctx.strokeRect(this.x - 3, this.y - 3, this.width + 6, this.height + 6);
        }
        
        // Speed buff particles
        if (this.speedBuff > 0 && Math.random() > 0.5) {
            particles.push({
                x: this.x + Math.random() * this.width,
                y: this.y + this.height,
                vx: 0, vy: -1,
                life: 15, color: '#00ff88', size: 3
            });
        }
        
        // Damage buff glow
        if (this.damageBuff > 0) {
            ctx.fillStyle = `rgba(255, 50, 0, ${0.2 + Math.sin(Date.now()/100) * 0.1})`;
            ctx.fillRect(this.x - 1, this.y - 1, this.width + 2, this.height + 2);
        }
        
        PixelArt.drawCharacter(this.x, this.y, this.id, this.state, this.stateTimer, this.facing);
    }
}

// ============================================
// PARTICLES
// ============================================
function spawnParticles(x, y, color, count) {
    for (let i = 0; i < count; i++) {
        particles.push({
            x: x + (Math.random()-0.5) * 10,
            y: y + (Math.random()-0.5) * 10,
            vx: (Math.random()-0.5) * 6,
            vy: (Math.random()-0.5) * 6 - 2,
            life: 20 + Math.random() * 20,
            color: color,
            size: 2 + Math.random() * 4
        });
    }
}

function updateParticles() {
    for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.1;
        p.life--;
        if (p.life <= 0) particles.splice(i, 1);
    }
}

function drawParticles() {
    particles.forEach(p => {
        const alpha = p.life / 40;
        ctx.globalAlpha = Math.min(1, alpha);
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x, p.y, p.size, p.size);
    });
    ctx.globalAlpha = 1;
}

// ============================================
// PROJECTILES
// ============================================
function updateProjectiles() {
    for (let i = projectiles.length - 1; i >= 0; i--) {
        const p = projectiles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.life--;
        
        // Trail particles
        if (Math.random() > 0.3) {
            particles.push({
                x: p.x + Math.random() * p.size,
                y: p.y + Math.random() * p.size,
                vx: (Math.random()-0.5) * 2,
                vy: (Math.random()-0.5) * 2,
                life: 10 + Math.random() * 10,
                color: p.color,
                size: 2 + Math.random() * 3
            });
        }
        
        // Check hit
        const target = p.owner === 1 ? player2 : player1;
        if (p.x < target.x + target.width && p.x + p.size > target.x &&
            p.y < target.y + target.height && p.y + p.size > target.y) {
            let dmg = p.damage;
            if (target.isBlocking) {
                dmg *= (1 - BLOCK_REDUCTION);
                spawnParticles(target.x + 20, target.y + 20, '#88f', 6);
            } else {
                target.state = 'hit';
                target.stateTimer = 15;
                spawnParticles(target.x + 20, target.y + 20, p.color, 12);
            }
            if (target.shieldBuff > 0) dmg *= 0.5;
            target.hp = Math.max(0, target.hp - dmg);
            projectiles.splice(i, 1);
            continue;
        }
        
        // Out of bounds or expired
        if (p.life <= 0 || p.x < -20 || p.x > W + 20) {
            projectiles.splice(i, 1);
        }
    }
}

function drawProjectiles() {
    projectiles.forEach(p => {
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x, p.y, p.size, p.size);
        // Glow
        ctx.fillStyle = `rgba(255,255,255,0.5)`;
        ctx.fillRect(p.x + 2, p.y + 2, p.size - 4, p.size - 4);
    });
}



// ============================================
// ITEMS SYSTEM (道具赛模式)
// ============================================
const ITEM_TYPES = [
    { name: '回血药', icon: '❤️', color: '#ff4444', effect: 'heal' },
    { name: '加速靴', icon: '👟', color: '#00ff88', effect: 'speed' },
    { name: '护盾', icon: '🛡️', color: '#4488ff', effect: 'shield' },
    { name: '力量药', icon: '💪', color: '#ff8800', effect: 'damage' },
    { name: '炸弹', icon: '💣', color: '#ff0000', effect: 'bomb' },
    { name: '闪现', icon: '✨', color: '#ffcc00', effect: 'teleport' }
];

function spawnItem() {
    if (items.length >= 3) return;
    const type = ITEM_TYPES[Math.floor(Math.random() * ITEM_TYPES.length)];
    items.push({
        x: 80 + Math.random() * (W - 160),
        y: GROUND_Y - 30 - Math.random() * 100,
        width: 20,
        height: 20,
        type: type,
        bobOffset: Math.random() * Math.PI * 2,
        life: 600 // 10 seconds
    });
}

function updateItems() {
    if (gameMode !== 'items') return;
    
    itemSpawnTimer++;
    if (itemSpawnTimer >= 180) { // Every 3 seconds
        spawnItem();
        itemSpawnTimer = 0;
    }
    
    for (let i = items.length - 1; i >= 0; i--) {
        const item = items[i];
        item.life--;
        if (item.life <= 0) {
            items.splice(i, 1);
            continue;
        }
        
        // Check pickup by players
        [player1, player2].forEach(player => {
            if (player.x + player.width > item.x && player.x < item.x + item.width &&
                player.y + player.height > item.y && player.y < item.y + item.height) {
                applyItem(player, item.type, player === player1 ? player2 : player1);
                items.splice(i, 1);
            }
        });
    }
}

function applyItem(player, itemType, opponent) {
    switch (itemType.effect) {
        case 'heal':
            player.hp = Math.min(player.maxHp, player.hp + 25);
            spawnParticles(player.x + 20, player.y + 20, '#ff4444', 10);
            break;
        case 'speed':
            player.speedBuff = 300; // 5 seconds
            spawnParticles(player.x + 20, player.y + 40, '#00ff88', 8);
            break;
        case 'shield':
            player.shieldBuff = 360; // 6 seconds
            spawnParticles(player.x + 20, player.y + 20, '#4488ff', 8);
            break;
        case 'damage':
            player.damageBuff = 300; // 5 seconds
            spawnParticles(player.x + 20, player.y + 20, '#ff8800', 8);
            break;
        case 'bomb':
            // Damages both but more to opponent
            opponent.hp = Math.max(0, opponent.hp - 15);
            player.hp = Math.max(0, player.hp - 5);
            opponent.state = 'hit';
            opponent.stateTimer = 15;
            spawnParticles(player.x + 20, player.y + 20, '#ff0000', 20);
            spawnParticles(opponent.x + 20, opponent.y + 20, '#ff4400', 15);
            break;
        case 'teleport':
            // Swap positions
            const tmpX = player.x;
            player.x = opponent.x;
            opponent.x = tmpX;
            spawnParticles(player.x + 20, player.y + 20, '#ffcc00', 12);
            spawnParticles(opponent.x + 20, opponent.y + 20, '#ffcc00', 12);
            break;
    }
}

function drawItems() {
    items.forEach(item => {
        const bob = Math.sin(Date.now() / 300 + item.bobOffset) * 4;
        const x = item.x;
        const y = item.y + bob;
        
        // Glow
        ctx.fillStyle = item.type.color + '44';
        ctx.fillRect(x - 4, y - 4, 28, 28);
        
        // Box
        ctx.fillStyle = item.type.color;
        ctx.fillRect(x, y, 20, 20);
        ctx.fillStyle = '#fff';
        ctx.fillRect(x + 4, y + 4, 12, 12);
        ctx.fillStyle = item.type.color;
        ctx.fillRect(x + 6, y + 6, 8, 8);
        
        // Blinking when about to disappear
        if (item.life < 120 && Math.floor(Date.now() / 200) % 2 === 0) {
            ctx.fillStyle = 'rgba(255,255,255,0.5)';
            ctx.fillRect(x, y, 20, 20);
        }
    });
}

// ============================================
// INPUT SYSTEM
// ============================================
const keys = {};
window.addEventListener('keydown', e => { keys[e.key.toLowerCase()] = true; e.preventDefault(); });
window.addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; e.preventDefault(); });

function handleInput() {
    // Player 1: WASD + F(attack) + G(block) + 1/2/3(skills)
    let p1dx = 0;
    if (keys['a']) p1dx -= 1;
    if (keys['d']) p1dx += 1;
    player1.move(p1dx);
    
    if (keys['w']) { player1.jump(); keys['w'] = false; }
    if (keys['f']) { player1.attack(player2); keys['f'] = false; }
    player1.block(!!keys['g']);
    
    if (keys['1']) { player1.useSkill(0, player2); keys['1'] = false; }
    if (keys['2']) { player1.useSkill(1, player2); keys['2'] = false; }
    if (keys['3']) { player1.useSkill(2, player2); keys['3'] = false; }
    
    // Player 2: Arrows + L(attack) + K(block) + 7/8/9(skills)
    let p2dx = 0;
    if (keys['arrowleft']) p2dx -= 1;
    if (keys['arrowright']) p2dx += 1;
    player2.move(p2dx);
    
    if (keys['arrowup']) { player2.jump(); keys['arrowup'] = false; }
    if (keys['l']) { player2.attack(player1); keys['l'] = false; }
    player2.block(!!keys['k']);
    
    if (keys['7']) { player2.useSkill(0, player1); keys['7'] = false; }
    if (keys['8']) { player2.useSkill(1, player1); keys['8'] = false; }
    if (keys['9']) { player2.useSkill(2, player1); keys['9'] = false; }
}

// ============================================
// BACKGROUND / STAGE
// ============================================
function drawBackground() {
    // Sky gradient
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#1a0533');
    grad.addColorStop(0.6, '#16213e');
    grad.addColorStop(1, '#0f3460');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
    
    // Stars
    ctx.fillStyle = '#fff';
    for (let i = 0; i < 30; i++) {
        const sx = (i * 97 + 13) % W;
        const sy = (i * 53 + 7) % (H * 0.5);
        const blink = Math.sin(Date.now() / 1000 + i) > 0.5 ? 2 : 1;
        ctx.fillRect(sx, sy, blink, blink);
    }
    
    // Moon
    ctx.fillStyle = '#ffeecc';
    ctx.beginPath();
    ctx.arc(680, 60, 25, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1a0533';
    ctx.beginPath();
    ctx.arc(690, 55, 20, 0, Math.PI * 2);
    ctx.fill();
    
    // Background buildings
    ctx.fillStyle = '#0a1628';
    ctx.fillRect(50, H - 150, 40, 90);
    ctx.fillRect(100, H - 130, 50, 70);
    ctx.fillRect(200, H - 170, 35, 110);
    ctx.fillRect(500, H - 140, 45, 80);
    ctx.fillRect(600, H - 160, 55, 100);
    ctx.fillRect(700, H - 120, 40, 60);
    
    // Building windows
    ctx.fillStyle = '#ffcc00';
    for (let bx of [55, 108, 207, 508, 610, 706]) {
        for (let by = H - 140; by < H - 70; by += 20) {
            if (Math.random() > 0.3) {
                ctx.fillRect(bx + 5, by, 4, 6);
                ctx.fillRect(bx + 15, by, 4, 6);
            }
        }
    }
    
    // Ground
    ctx.fillStyle = '#2d2d44';
    ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);
    
    // Ground detail
    ctx.fillStyle = '#3d3d55';
    ctx.fillRect(0, GROUND_Y, W, 4);
    for (let i = 0; i < W; i += 20) {
        ctx.fillRect(i, GROUND_Y + 4, 10, 2);
    }
    
    // Decorative pillars
    ctx.fillStyle = '#1a1a33';
    ctx.fillRect(80, GROUND_Y - 80, 12, 80);
    ctx.fillRect(W - 92, GROUND_Y - 80, 12, 80);
    ctx.fillStyle = '#333355';
    ctx.fillRect(76, GROUND_Y - 85, 20, 8);
    ctx.fillRect(W - 96, GROUND_Y - 85, 20, 8);
}

// ============================================
// UI UPDATE
// ============================================
function updateUI() {
    // Health bars
    const p1Fill = document.getElementById('p1-health');
    const p2Fill = document.getElementById('p2-health');
    
    p1Fill.style.width = (player1.hp / player1.maxHp * 100) + '%';
    p2Fill.style.width = (player2.hp / player2.maxHp * 100) + '%';
    
    // Health bar colors
    [p1Fill, p2Fill].forEach((fill, idx) => {
        const hp = idx === 0 ? player1.hp : player2.hp;
        fill.className = 'health-fill';
        if (hp <= 25) fill.classList.add('low');
        else if (hp <= 50) fill.classList.add('medium');
    });
    
    // Skill cooldowns
    for (let i = 0; i < 3; i++) {
        const p1Skill = document.getElementById(`p1-skill${i+1}`);
        const p2Skill = document.getElementById(`p2-skill${i+1}`);
        const p1cd = player1.skills[i].cooldown / player1.skills[i].maxCd;
        const p2cd = player2.skills[i].cooldown / player2.skills[i].maxCd;
        
        p1Skill.querySelector('.cd-overlay').style.height = (p1cd * 100) + '%';
        p2Skill.querySelector('.cd-overlay').style.height = (p2cd * 100) + '%';
        
        p1Skill.className = 'skill-icon' + (p1cd === 0 ? ' ready' : '');
        p2Skill.className = 'skill-icon' + (p2cd === 0 ? ' ready' : '');
    }
    
    // Timer
    document.getElementById('timer').textContent = Math.ceil(roundTimer);
}

function showMessage(text, duration) {
    const overlay = document.getElementById('message-overlay');
    overlay.textContent = text;
    overlay.style.display = 'block';
    setTimeout(() => { overlay.style.display = 'none'; }, duration || 2000);
}

// ============================================
// GAME LOGIC
// ============================================
let player1, player2;

function startGame(mode) {
    gameMode = mode;
    gameState = 'playing';
    roundTimer = 60;
    particles = [];
    projectiles = [];
    items = [];
    itemSpawnTimer = 0;
    
    player1 = new Player(1, 100);
    player2 = new Player(2, W - 150);
    
    document.getElementById('menu-screen').style.display = 'none';
    document.getElementById('game-ui').style.display = 'block';
    
    document.getElementById('round-text').textContent = 
        mode === 'items' ? '道具赛' : 'FIGHT!';
    
    // Start timer
    if (timerInterval) clearInterval(timerInterval);
    timerInterval = setInterval(() => {
        if (gameState === 'playing') {
            roundTimer -= 1;
            if (roundTimer <= 0) {
                endRound();
            }
        }
    }, 1000);
    
    showMessage('FIGHT!', 1500);
}

function endRound() {
    gameState = 'roundEnd';
    if (timerInterval) clearInterval(timerInterval);
    
    let winner;
    if (player1.hp <= 0) winner = 'P2 获胜!';
    else if (player2.hp <= 0) winner = 'P1 获胜!';
    else if (player1.hp > player2.hp) winner = 'P1 获胜!';
    else if (player2.hp > player1.hp) winner = 'P2 获胜!';
    else winner = '平局!';
    
    showMessage(winner, 3000);
    
    // Return to menu after delay
    setTimeout(() => {
        gameState = 'menu';
        document.getElementById('menu-screen').style.display = 'flex';
        document.getElementById('game-ui').style.display = 'none';
    }, 3500);
}

function checkWinCondition() {
    if (player1.hp <= 0 || player2.hp <= 0) {
        endRound();
    }
}

// ============================================
// MAIN GAME LOOP
// ============================================
function gameLoop() {
    if (gameState === 'playing') {
        handleInput();
        player1.update();
        player2.update();
        updateProjectiles();
        updateParticles();
        updateItems();
        checkWinCondition();
        updateUI();
    }
    
    // Render
    ctx.clearRect(0, 0, W, H);
    drawBackground();
    
    if (gameState === 'playing' || gameState === 'roundEnd') {
        drawItems();
        player1.draw();
        player2.draw();
        drawProjectiles();
        drawParticles();
        
        // Draw item mode indicator
        if (gameMode === 'items') {
            ctx.fillStyle = 'rgba(255,200,0,0.8)';
            ctx.font = '10px monospace';
            ctx.fillText('🎁 道具赛模式', W/2 - 40, H - 10);
        }
    }
    
    requestAnimationFrame(gameLoop);
}

// ============================================
// MENU EVENTS
// ============================================
document.getElementById('btn-normal').addEventListener('click', () => startGame('normal'));
document.getElementById('btn-items').addEventListener('click', () => startGame('items'));

// Start the loop
gameLoop();
