import React, { useEffect, useRef } from 'react';
import { playShootSound, playExplosionSound, playPowerupSound, playPlayerHitSound } from '../lib/audio';

interface GameProps {
  onGameOver: (score: number) => void;
  onScoreUpdate: (score: number, lives: number) => void;
}

const LOGICAL_WIDTH = 800;
const LOGICAL_HEIGHT = 600;

export default function Game({ onGameOver, onScoreUpdate }: GameProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Game State
    let animationFrameId: number;
    let lastTime = performance.now();
    let score = 0;
    let gameTime = 0;
    let isGameOver = false;

    // Input State
    const keys = {
      ArrowUp: false,
      ArrowDown: false,
      ArrowLeft: false,
      ArrowRight: false,
      w: false,
      a: false,
      s: false,
      d: false,
      ' ': false,
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (keys.hasOwnProperty(e.key)) {
        keys[e.key as keyof typeof keys] = true;
        if (e.key === ' ' || e.key.startsWith('Arrow')) {
          e.preventDefault();
        }
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (keys.hasOwnProperty(e.key)) {
        keys[e.key as keyof typeof keys] = false;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    // Entities
    const player = {
      x: LOGICAL_WIDTH / 2 - 20,
      y: LOGICAL_HEIGHT - 60,
      w: 40,
      h: 40,
      speed: 300,
      color: '#00ffff',
      cooldown: 0,
      maxCooldown: 0.15,
      lives: 3,
      weaponLevel: 1,
      invulnerableTimer: 0,
    };

    interface Bullet {
      x: number;
      y: number;
      w: number;
      h: number;
      dy: number;
      color: string;
      isEnemy: boolean;
      damage: number;
    }
    let bullets: Bullet[] = [];

    interface Enemy {
      x: number;
      y: number;
      w: number;
      h: number;
      dy: number;
      dx: number;
      hp: number;
      maxHp: number;
      color: string;
      type: 'basic' | 'weaver' | 'tank';
      shootTimer: number;
    }
    let enemies: Enemy[] = [];

    interface Particle {
      x: number;
      y: number;
      vx: number;
      vy: number;
      life: number;
      maxLife: number;
      color: string;
      size: number;
    }
    let particles: Particle[] = [];

    interface Star {
      x: number;
      y: number;
      size: number;
      speed: number;
      brightness: number;
    }
    let stars: Star[] = Array.from({ length: 100 }).map(() => ({
      x: Math.random() * LOGICAL_WIDTH,
      y: Math.random() * LOGICAL_HEIGHT,
      size: Math.random() * 2 + 1,
      speed: Math.random() * 50 + 10,
      brightness: Math.random(),
    }));

    interface PowerUp {
      x: number;
      y: number;
      w: number;
      h: number;
      dy: number;
      type: 'health' | 'weapon';
      color: string;
    }
    let powerUps: PowerUp[] = [];

    let enemySpawnTimer = 0;
    let enemySpawnRate = 1.5; // seconds

    const spawnParticles = (x: number, y: number, color: string, count: number, speedMultiplier = 1) => {
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = Math.random() * 100 * speedMultiplier + 50;
        particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 1,
          maxLife: Math.random() * 0.5 + 0.2,
          color,
          size: Math.random() * 3 + 1,
        });
      }
    };

    const spawnEnemy = () => {
      const types: ('basic' | 'weaver' | 'tank')[] = ['basic'];
      if (gameTime > 10) types.push('weaver');
      if (gameTime > 30) types.push('tank');

      const type = types[Math.floor(Math.random() * types.length)];
      
      let w = 30, h = 30, hp = 1, speed = 100, color = '#ff00ff', dx = 0;
      
      if (type === 'weaver') {
        w = 25; h = 25; hp = 1; speed = 150; color = '#ff00ff'; dx = (Math.random() > 0.5 ? 1 : -1) * 100;
      } else if (type === 'tank') {
        w = 50; h = 50; hp = 5; speed = 50; color = '#ff00ff';
      }

      // Increase difficulty over time
      hp += Math.floor(gameTime / 60);
      speed += gameTime * 0.5;

      enemies.push({
        x: Math.random() * (LOGICAL_WIDTH - w),
        y: -h,
        w,
        h,
        dy: speed,
        dx,
        hp,
        maxHp: hp,
        color,
        type,
        shootTimer: Math.random() * 2 + 1,
      });
    };

    const spawnPowerUp = (x: number, y: number) => {
      if (Math.random() > 0.1) return; // 10% chance
      const type = Math.random() > 0.5 ? 'health' : 'weapon';
      powerUps.push({
        x,
        y,
        w: 20,
        h: 20,
        dy: 50,
        type,
        color: type === 'health' ? '#00ffff' : '#ff00ff',
      });
    };

    const checkCollision = (r1: {x: number, y: number, w: number, h: number}, r2: {x: number, y: number, w: number, h: number}) => {
      return (
        r1.x < r2.x + r2.w &&
        r1.x + r1.w > r2.x &&
        r1.y < r2.y + r2.h &&
        r1.y + r1.h > r2.y
      );
    };

    const update = (dt: number) => {
      if (isGameOver) return;

      gameTime += dt;
      
      // Update difficulty
      enemySpawnRate = Math.max(0.3, 1.5 - gameTime * 0.01);

      // Player movement
      let dx = 0;
      let dy = 0;
      if (keys.ArrowLeft || keys.a) dx -= 1;
      if (keys.ArrowRight || keys.d) dx += 1;
      if (keys.ArrowUp || keys.w) dy -= 1;
      if (keys.ArrowDown || keys.s) dy += 1;

      // Normalize diagonal movement
      if (dx !== 0 && dy !== 0) {
        const length = Math.sqrt(dx * dx + dy * dy);
        dx /= length;
        dy /= length;
      }

      player.x += dx * player.speed * dt;
      player.y += dy * player.speed * dt;

      // Clamp player to screen
      player.x = Math.max(0, Math.min(LOGICAL_WIDTH - player.w, player.x));
      player.y = Math.max(0, Math.min(LOGICAL_HEIGHT - player.h, player.y));

      if (player.invulnerableTimer > 0) {
        player.invulnerableTimer -= dt;
      }

      // Player shooting
      if (player.cooldown > 0) player.cooldown -= dt;
      if (keys[' '] && player.cooldown <= 0) {
        playShootSound();
        player.cooldown = player.maxCooldown;
        
        if (player.weaponLevel === 1) {
          bullets.push({ x: player.x + player.w / 2 - 2, y: player.y, w: 4, h: 15, dy: -500, color: '#00ffff', isEnemy: false, damage: 1 });
        } else if (player.weaponLevel === 2) {
          bullets.push({ x: player.x + player.w * 0.2 - 2, y: player.y, w: 4, h: 15, dy: -500, color: '#00ffff', isEnemy: false, damage: 1 });
          bullets.push({ x: player.x + player.w * 0.8 - 2, y: player.y, w: 4, h: 15, dy: -500, color: '#00ffff', isEnemy: false, damage: 1 });
        } else {
          bullets.push({ x: player.x + player.w / 2 - 2, y: player.y, w: 4, h: 15, dy: -500, color: '#00ffff', isEnemy: false, damage: 1 });
          bullets.push({ x: player.x + player.w * 0.2 - 2, y: player.y + 10, w: 4, h: 15, dy: -500, color: '#00ffff', isEnemy: false, damage: 1 });
          bullets.push({ x: player.x + player.w * 0.8 - 2, y: player.y + 10, w: 4, h: 15, dy: -500, color: '#00ffff', isEnemy: false, damage: 1 });
        }
      }

      // Update bullets
      for (let i = bullets.length - 1; i >= 0; i--) {
        const b = bullets[i];
        b.y += b.dy * dt;
        if (b.y < -50 || b.y > LOGICAL_HEIGHT + 50) {
          bullets.splice(i, 1);
        }
      }

      // Update enemies
      enemySpawnTimer -= dt;
      if (enemySpawnTimer <= 0) {
        spawnEnemy();
        enemySpawnTimer = enemySpawnRate;
      }

      for (let i = enemies.length - 1; i >= 0; i--) {
        const e = enemies[i];
        e.y += e.dy * dt;
        e.x += e.dx * dt;

        if (e.type === 'weaver') {
          if (e.x < 0 || e.x + e.w > LOGICAL_WIDTH) {
            e.dx *= -1;
            e.x = Math.max(0, Math.min(LOGICAL_WIDTH - e.w, e.x));
          }
        }

        // Enemy shooting
        e.shootTimer -= dt;
        if (e.shootTimer <= 0 && e.y > 0 && e.y < LOGICAL_HEIGHT / 2) {
          e.shootTimer = Math.random() * 2 + 1;
          bullets.push({
            x: e.x + e.w / 2 - 2,
            y: e.y + e.h,
            w: 4,
            h: 15,
            dy: 300,
            color: '#ff00ff',
            isEnemy: true,
            damage: 1
          });
        }

        if (e.y > LOGICAL_HEIGHT) {
          enemies.splice(i, 1);
          continue;
        }

        // Collision with player
        if (player.invulnerableTimer <= 0 && checkCollision(player, e)) {
          playPlayerHitSound();
          spawnParticles(player.x + player.w/2, player.y + player.h/2, player.color, 20);
          player.lives -= 1;
          player.invulnerableTimer = 2;
          player.weaponLevel = Math.max(1, player.weaponLevel - 1);
          enemies.splice(i, 1);
          onScoreUpdate(score, player.lives);
          if (player.lives <= 0) {
            isGameOver = true;
            onGameOver(score);
          }
          continue;
        }

        // Collision with player bullets
        for (let j = bullets.length - 1; j >= 0; j--) {
          const b = bullets[j];
          if (!b.isEnemy && checkCollision(b, e)) {
            e.hp -= b.damage;
            bullets.splice(j, 1);
            spawnParticles(b.x, b.y, e.color, 5, 0.5);
            
            if (e.hp <= 0) {
              playExplosionSound();
              spawnParticles(e.x + e.w/2, e.y + e.h/2, e.color, 30);
              spawnPowerUp(e.x + e.w/2, e.y + e.h/2);
              score += e.maxHp * 100;
              onScoreUpdate(score, player.lives);
              enemies.splice(i, 1);
            }
            break; // Bullet destroyed, move to next enemy
          }
        }
      }

      // Enemy bullets hitting player
      for (let i = bullets.length - 1; i >= 0; i--) {
        const b = bullets[i];
        if (b.isEnemy && player.invulnerableTimer <= 0 && checkCollision(b, player)) {
          playPlayerHitSound();
          spawnParticles(player.x + player.w/2, player.y + player.h/2, player.color, 20);
          player.lives -= 1;
          player.invulnerableTimer = 2;
          player.weaponLevel = Math.max(1, player.weaponLevel - 1);
          bullets.splice(i, 1);
          onScoreUpdate(score, player.lives);
          if (player.lives <= 0) {
            isGameOver = true;
            onGameOver(score);
          }
        }
      }

      // Update powerups
      for (let i = powerUps.length - 1; i >= 0; i--) {
        const p = powerUps[i];
        p.y += p.dy * dt;
        if (p.y > LOGICAL_HEIGHT) {
          powerUps.splice(i, 1);
          continue;
        }

        if (checkCollision(player, p)) {
          playPowerupSound();
          if (p.type === 'health') {
            player.lives = Math.min(5, player.lives + 1);
          } else if (p.type === 'weapon') {
            player.weaponLevel = Math.min(3, player.weaponLevel + 1);
          }
          score += 50;
          onScoreUpdate(score, player.lives);
          spawnParticles(p.x + p.w/2, p.y + p.h/2, p.color, 15);
          powerUps.splice(i, 1);
        }
      }

      // Update particles
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= dt;
        if (p.life <= 0) {
          particles.splice(i, 1);
        }
      }

      // Update stars
      for (const star of stars) {
        star.y += star.speed * dt;
        if (star.y > LOGICAL_HEIGHT) {
          star.y = 0;
          star.x = Math.random() * LOGICAL_WIDTH;
        }
      }
    };

    const draw = () => {
      // Clear background
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

      // Draw stars
      for (const star of stars) {
        ctx.fillStyle = `rgba(0, 255, 255, ${star.brightness * 0.5})`;
        ctx.fillRect(star.x, star.y, star.size, star.size);
      }

      // Draw particles
      for (const p of particles) {
        ctx.fillStyle = p.color;
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Draw powerups
      for (const p of powerUps) {
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 10;
        ctx.beginPath();
        if (p.type === 'health') {
          // Draw cross
          ctx.fillRect(p.x + p.w/2 - 2, p.y, 4, p.h);
          ctx.fillRect(p.x, p.y + p.h/2 - 2, p.w, 4);
        } else {
          // Draw triangle
          ctx.moveTo(p.x + p.w/2, p.y);
          ctx.lineTo(p.x + p.w, p.y + p.h);
          ctx.lineTo(p.x, p.y + p.h);
        }
        ctx.fill();
        ctx.shadowBlur = 0;
      }

      // Draw bullets
      for (const b of bullets) {
        ctx.fillStyle = b.color;
        ctx.shadowColor = b.color;
        ctx.shadowBlur = 5;
        ctx.fillRect(b.x, b.y, b.w, b.h);
        ctx.shadowBlur = 0;
      }

      // Draw enemies
      for (const e of enemies) {
        ctx.fillStyle = e.color;
        ctx.shadowColor = e.color;
        ctx.shadowBlur = 10;
        
        ctx.beginPath();
        if (e.type === 'basic') {
          ctx.moveTo(e.x, e.y);
          ctx.lineTo(e.x + e.w, e.y);
          ctx.lineTo(e.x + e.w/2, e.y + e.h);
        } else if (e.type === 'weaver') {
          ctx.moveTo(e.x + e.w/2, e.y);
          ctx.lineTo(e.x + e.w, e.y + e.h/2);
          ctx.lineTo(e.x + e.w/2, e.y + e.h);
          ctx.lineTo(e.x, e.y + e.h/2);
        } else if (e.type === 'tank') {
          ctx.fillRect(e.x, e.y, e.w, e.h);
        }
        ctx.fill();
        ctx.shadowBlur = 0;

        // Health bar for tank
        if (e.type === 'tank' && e.hp < e.maxHp) {
          ctx.fillStyle = '#000000';
          ctx.fillRect(e.x, e.y - 8, e.w, 4);
          ctx.fillStyle = '#00ffff';
          ctx.fillRect(e.x, e.y - 8, e.w * (e.hp / e.maxHp), 4);
        }
      }

      // Draw player
      if (!isGameOver) {
        if (player.invulnerableTimer <= 0 || Math.floor(player.invulnerableTimer * 10) % 2 === 0) {
          ctx.fillStyle = player.color;
          ctx.shadowColor = player.color;
          ctx.shadowBlur = 15;
          
          ctx.beginPath();
          ctx.moveTo(player.x + player.w / 2, player.y);
          ctx.lineTo(player.x + player.w, player.y + player.h);
          ctx.lineTo(player.x + player.w / 2, player.y + player.h - 10);
          ctx.lineTo(player.x, player.y + player.h);
          ctx.fill();
          
          // Engine flame
          ctx.fillStyle = '#ff00ff';
          ctx.shadowColor = '#ff00ff';
          ctx.beginPath();
          ctx.moveTo(player.x + player.w / 2 - 5, player.y + player.h - 8);
          ctx.lineTo(player.x + player.w / 2 + 5, player.y + player.h - 8);
          ctx.lineTo(player.x + player.w / 2, player.y + player.h + Math.random() * 15 + 5);
          ctx.fill();
          
          ctx.shadowBlur = 0;
        }
      }
    };

    const loop = (time: number) => {
      const dt = Math.min((time - lastTime) / 1000, 0.1); // Cap dt at 100ms
      lastTime = time;

      update(dt);
      draw();

      if (!isGameOver) {
        animationFrameId = requestAnimationFrame(loop);
      }
    };

    // Initial score update
    onScoreUpdate(0, player.lives);
    
    animationFrameId = requestAnimationFrame(loop);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      cancelAnimationFrame(animationFrameId);
    };
  }, [onGameOver, onScoreUpdate]);

  return (
    <div className="w-full h-full flex items-center justify-center bg-black overflow-hidden">
      <canvas
        ref={canvasRef}
        width={LOGICAL_WIDTH}
        height={LOGICAL_HEIGHT}
        className="max-w-full max-h-full object-contain border-2 border-cyan-400 shadow-[0_0_30px_#ff00ff] rounded-none"
        style={{ aspectRatio: `${LOGICAL_WIDTH}/${LOGICAL_HEIGHT}` }}
      />
    </div>
  );
}
