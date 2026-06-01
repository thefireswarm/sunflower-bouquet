/**
 * ZEROG — Anti-Gravity FPS
 * Three.js browser-based game based on game.txt design document
 */

(function () {
  'use strict';

  // ─── CONSTANTS ───────────────────────────────────────────────
  const WORLD_SIZE = 300;
  const ENEMY_COUNT = 10;
  const MAX_AMMO = 30;
  const FIRE_RATE = 150;
  const RELOAD_TIME = 2000;
  const BULLET_SPEED = 5;
  const PLAYER_BASE_SPEED = 0.12;
  const BOOST_SPEED = 0.32;
  const BOOST_MAX = 100;
  const BOOST_REGEN = 0.2;
  const BOOST_DRAIN = 1.2;
  const GRAVITY_ZONE_SIZE = 40;
  const HEAT_PER_SHOT = 8;
  const HEAT_COOLDOWN = 3;

  // ─── STATE ───────────────────────────────────────────────────
  let gameRunning = false;
  let gamePaused = false;
  let camera, renderer, scene;
  let enemies = [], bullets = [], particles = [];
  let keys = {};
  let yaw = 0, pitch = 0;
  let health = 100, oxygen = 100, boost = BOOST_MAX;
  let ammo = MAX_AMMO, heat = 0;
  let score = 0, kills = 0;
  let lastFire = 0, reloading = false, overheated = false;
  let clock, animId;
  let inGravZone = false;
  let gravityYVel = 0;
  let playerVelocity;
  let radarCtx, radarCanvas;
  let asteroids = [];
  let stationParts = [];
  let gravZoneMesh;
  let pointerLocked = false;

  // Mouse tracking (works with or without pointer lock)
  let lastMouseX = -1, lastMouseY = -1;

  // ─── DOM REFS ────────────────────────────────────────────────
  const menuEl        = document.getElementById('menu');
  const hudEl         = document.getElementById('hud');
  const endScreenEl   = document.getElementById('endScreen');
  const pauseScreenEl = document.getElementById('pauseScreen');
  const startBtn      = document.getElementById('startBtn');
  const restartBtn    = document.getElementById('restartBtn');
  const resumeBtn     = document.getElementById('resumeBtn');
  const healthBar     = document.getElementById('healthBar');
  const healthVal     = document.getElementById('healthVal');
  const oxygenBar     = document.getElementById('oxygenBar');
  const oxygenVal     = document.getElementById('oxygenVal');
  const heatBar       = document.getElementById('heatBar');
  const boostBar      = document.getElementById('boostBar');
  const currentAmmoEl = document.getElementById('currentAmmo');
  const velDisplay    = document.getElementById('velDisplay');
  const enemyCount    = document.getElementById('enemyCount');
  const scoreDisplay  = document.getElementById('scoreDisplay');
  const reloadMsg     = document.getElementById('reloadMsg');
  const overheatMsg   = document.getElementById('overheatMsg');
  const gravZoneEl    = document.getElementById('gravZone');
  const hitMarker     = document.getElementById('hitMarker');
  const killFeed      = document.getElementById('killFeed');

  // Damage flash overlay
  const flashEl = document.createElement('div');
  flashEl.id = 'damageFlash';
  document.body.appendChild(flashEl);

  // ─── INIT THREE.JS ───────────────────────────────────────────
  function initThree() {
    const canvas = document.getElementById('gameCanvas');
    renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;

    scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x010812, 0.004);

    camera = new THREE.PerspectiveCamera(80, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.set(0, 2, 20);

    clock = new THREE.Clock();
    playerVelocity = new THREE.Vector3();

    radarCanvas = document.getElementById('radarCanvas');
    radarCtx = radarCanvas.getContext('2d');

    buildScene();
  }

  // ─── SCENE BUILDING ──────────────────────────────────────────
  function buildScene() {
    // Stars
    var starGeo = new THREE.BufferGeometry();
    var starVerts = [];
    for (var i = 0; i < 3000; i++) {
      starVerts.push(
        (Math.random() - 0.5) * 1800,
        (Math.random() - 0.5) * 1800,
        (Math.random() - 0.5) * 1800
      );
    }
    starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starVerts, 3));
    var starMat = new THREE.PointsMaterial({ color: 0xffffff, size: 1.2, sizeAttenuation: true });
    scene.add(new THREE.Points(starGeo, starMat));

    // Lighting
    scene.add(new THREE.AmbientLight(0x0a1a2a, 1.5));
    var pl1 = new THREE.PointLight(0x00f5ff, 2, 200);
    pl1.position.set(30, 20, -40);
    scene.add(pl1);
    var pl2 = new THREE.PointLight(0xff4ecd, 1.5, 180);
    pl2.position.set(-60, -30, 60);
    scene.add(pl2);

    buildSpaceStation();
    buildAsteroids();
    buildGravityZone();
  }

  function makeMat(color, emissive, emissiveIntensity) {
    return new THREE.MeshStandardMaterial({
      color: color,
      emissive: emissive || 0x000000,
      emissiveIntensity: emissiveIntensity || 0,
      roughness: 0.7,
      metalness: 0.6
    });
  }

  function buildSpaceStation() {
    // Central hub
    var hub = new THREE.Mesh(
      new THREE.CylinderGeometry(12, 12, 5, 12),
      makeMat(0x1a2a3a, 0x004488, 0.3)
    );
    hub.position.set(0, 0, -80);
    scene.add(hub);
    stationParts.push(hub);

    // 4 corridors at cardinal angles
    var angles = [0, Math.PI / 2, Math.PI, Math.PI * 1.5];
    for (var i = 0; i < angles.length; i++) {
      var ang = angles[i];

      var corridor = new THREE.Mesh(
        new THREE.BoxGeometry(4, 4, 30),
        makeMat(0x112233, 0x002244, 0.2)
      );
      corridor.position.set(Math.cos(ang) * 25, Math.sin(ang) * 25, -80);
      corridor.lookAt(new THREE.Vector3(0, 0, -80));
      scene.add(corridor);
      stationParts.push(corridor);

      // End pod
      var pod = new THREE.Mesh(
        new THREE.DodecahedronGeometry(6, 0),
        makeMat(0x1e3040, 0x0055aa, 0.4)
      );
      pod.position.set(Math.cos(ang) * 48, Math.sin(ang) * 48, -80);
      scene.add(pod);
      stationParts.push(pod);
    }

    // Grid floor
    var grid = new THREE.GridHelper(60, 20, 0x004466, 0x002233);
    grid.position.set(0, -15, -80);
    scene.add(grid);

    // Solar panels
    for (var j = 0; j < 6; j++) {
      var pAng = (j / 6) * Math.PI * 2;
      var panel = new THREE.Mesh(
        new THREE.BoxGeometry(20, 0.3, 6),
        makeMat(0x001133, 0x0044ff, 0.5)
      );
      panel.position.set(Math.cos(pAng) * 30, Math.sin(pAng) * 30, -80);
      panel.rotation.z = pAng + Math.PI / 2;
      scene.add(panel);
      stationParts.push(panel);
    }

    // Floating debris
    for (var k = 0; k < 20; k++) {
      var s = Math.random() * 2 + 0.5;
      var deb = new THREE.Mesh(
        new THREE.BoxGeometry(s, s, s),
        makeMat(0x223344)
      );
      deb.position.set(
        (Math.random() - 0.5) * 80,
        (Math.random() - 0.5) * 40,
        (Math.random() - 0.5) * 80 - 40
      );
      deb.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
      deb.userData.rotSpeed = new THREE.Vector3(
        (Math.random() - 0.5) * 0.01,
        (Math.random() - 0.5) * 0.01,
        (Math.random() - 0.5) * 0.01
      );
      scene.add(deb);
      stationParts.push(deb);
    }
  }

  function buildAsteroids() {
    for (var i = 0; i < 30; i++) {
      var r = Math.random() * 5 + 2;
      var geo = new THREE.DodecahedronGeometry(r, 1);
      var pos = geo.attributes.position;
      for (var v = 0; v < pos.count; v++) {
        pos.setXYZ(
          v,
          pos.getX(v) + (Math.random() - 0.5) * r * 0.4,
          pos.getY(v) + (Math.random() - 0.5) * r * 0.4,
          pos.getZ(v) + (Math.random() - 0.5) * r * 0.4
        );
      }
      geo.computeVertexNormals();
      var a = new THREE.Mesh(geo, makeMat(0x2a2018, 0x332200, 0.05));
      a.position.set(
        (Math.random() - 0.5) * WORLD_SIZE,
        (Math.random() - 0.5) * WORLD_SIZE,
        (Math.random() - 0.5) * WORLD_SIZE
      );
      a.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
      a.userData.rotSpeed = new THREE.Vector3(
        (Math.random() - 0.5) * 0.005,
        (Math.random() - 0.5) * 0.005,
        (Math.random() - 0.5) * 0.005
      );
      scene.add(a);
      asteroids.push(a);
    }
  }

  function buildGravityZone() {
    var geo = new THREE.TorusGeometry(GRAVITY_ZONE_SIZE / 2, 1.5, 8, 32);
    var mat = new THREE.MeshStandardMaterial({
      color: 0xff8c00, emissive: 0xff4400, emissiveIntensity: 1,
      transparent: true, opacity: 0.4
    });
    gravZoneMesh = new THREE.Mesh(geo, mat);
    gravZoneMesh.position.set(50, 10, -60);
    gravZoneMesh.rotation.x = Math.PI / 2;
    scene.add(gravZoneMesh);
  }

  // ─── ENEMY SYSTEM ────────────────────────────────────────────
  var ENEMY_TYPES = [
    { name: 'ASSAULT BOT',  color: 0xff2244, emissive: 0xff0000, speed: 0.05,  hp: 3, score: 100, size: 1.2 },
    { name: 'SNIPER DRONE', color: 0x8800ff, emissive: 0x4400aa, speed: 0.025, hp: 1, score: 200, size: 0.8 },
    { name: 'HEAVY BOT',    color: 0xff6600, emissive: 0x882200, speed: 0.03,  hp: 5, score: 300, size: 2.0 }
  ];

  function spawnEnemies() {
    for (var i = 0; i < enemies.length; i++) {
      if (enemies[i].mesh) scene.remove(enemies[i].mesh);
    }
    enemies = [];

    for (var j = 0; j < ENEMY_COUNT; j++) {
      var type = ENEMY_TYPES[Math.floor(Math.random() * ENEMY_TYPES.length)];
      var group = new THREE.Group();

      // Body
      var body = new THREE.Mesh(
        new THREE.OctahedronGeometry(type.size, 0),
        new THREE.MeshStandardMaterial({ color: type.color, emissive: type.emissive, emissiveIntensity: 0.8, roughness: 0.3, metalness: 0.8 })
      );
      group.add(body);

      // Eye
      var eye = new THREE.Mesh(
        new THREE.SphereGeometry(type.size * 0.25, 8, 8),
        new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 2 })
      );
      eye.position.z = type.size * 0.9;
      group.add(eye);

      // Ring
      var ring = new THREE.Mesh(
        new THREE.TorusGeometry(type.size * 0.8, 0.1, 6, 16),
        new THREE.MeshStandardMaterial({ color: type.emissive, emissive: type.emissive, emissiveIntensity: 2 })
      );
      group.add(ring);

      group.position.set(
        (Math.random() - 0.5) * 120,
        (Math.random() - 0.5) * 60,
        (Math.random() - 0.5) * 120
      );
      scene.add(group);

      enemies.push({
        mesh: group,
        hp: type.hp,
        speed: type.speed,
        score: type.score,
        name: type.name,
        vel: new THREE.Vector3((Math.random()-0.5)*0.02, (Math.random()-0.5)*0.02, (Math.random()-0.5)*0.02),
        attackTimer: Math.random() * 3,
        floatOffset: Math.random() * Math.PI * 2
      });
    }
    updateEnemyCount();
  }

  function updateEnemies(dt) {
    var camPos = camera.position;
    for (var i = 0; i < enemies.length; i++) {
      var e = enemies[i];
      if (!e.mesh) continue;

      e.floatOffset += dt * 0.8;
      e.mesh.position.y += Math.sin(e.floatOffset) * 0.005;
      e.mesh.children[0].rotation.x += dt * 1.2;
      e.mesh.children[0].rotation.y += dt * 0.8;

      var dist = e.mesh.position.distanceTo(camPos);
      if (dist < 100) {
        var dir = new THREE.Vector3().subVectors(camPos, e.mesh.position).normalize();
        e.vel.lerp(dir.multiplyScalar(e.speed), 0.05);
        e.mesh.lookAt(camPos);
        e.attackTimer -= dt;
        if (e.attackTimer <= 0 && dist < 50) {
          e.attackTimer = 2.5 + Math.random() * 2;
          enemyShoot(i);
        }
      } else {
        e.vel.x += (Math.random() - 0.5) * 0.002;
        e.vel.y += (Math.random() - 0.5) * 0.002;
        e.vel.z += (Math.random() - 0.5) * 0.002;
        e.vel.clampLength(0, 0.05);
      }

      e.mesh.position.add(e.vel);
      if (Math.abs(e.mesh.position.x) > WORLD_SIZE/2) e.vel.x *= -1;
      if (Math.abs(e.mesh.position.y) > WORLD_SIZE/2) e.vel.y *= -1;
      if (Math.abs(e.mesh.position.z) > WORLD_SIZE/2) e.vel.z *= -1;
    }
  }

  function enemyShoot(idx) {
    var e = enemies[idx];
    if (!e || !e.mesh) return;
    var dir = new THREE.Vector3().subVectors(camera.position, e.mesh.position).normalize();
    dir.x += (Math.random() - 0.5) * 0.2;
    dir.y += (Math.random() - 0.5) * 0.2;
    dir.normalize();
    spawnEnemyBullet(e.mesh.position.clone(), dir);
  }

  // ─── BULLETS ─────────────────────────────────────────────────
  function spawnBullet() {
    var dir = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
    var geo = new THREE.CylinderGeometry(0.05, 0.05, 0.6, 6);
    geo.rotateX(Math.PI / 2);
    var mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x00f5ff, emissive: 0x00ccff, emissiveIntensity: 3 }));
    mesh.position.copy(camera.position).addScaledVector(dir, 1.5);
    scene.add(mesh);
    bullets.push({ mesh: mesh, dir: dir.clone(), speed: BULLET_SPEED, owner: 'player', life: 200 });
  }

  function spawnEnemyBullet(origin, dir) {
    var geo = new THREE.CylinderGeometry(0.06, 0.06, 0.5, 6);
    geo.rotateX(Math.PI / 2);
    var mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0xff2244, emissive: 0xff0000, emissiveIntensity: 3 }));
    mesh.position.copy(origin);
    scene.add(mesh);
    bullets.push({ mesh: mesh, dir: dir.clone(), speed: BULLET_SPEED * 0.7, owner: 'enemy', life: 150 });
  }

  function updateBullets() {
    for (var i = bullets.length - 1; i >= 0; i--) {
      var b = bullets[i];
      b.mesh.position.addScaledVector(b.dir, b.speed);
      b.life--;

      if (b.owner === 'player') {
        var hit = false;
        for (var j = enemies.length - 1; j >= 0; j--) {
          var e = enemies[j];
          if (!e.mesh) continue;
          if (b.mesh.position.distanceTo(e.mesh.position) < 2.5) {
            e.hp--;
            showHitMarker();
            spawnExplosion(b.mesh.position, 0x00f5ff, 8);
            if (e.hp <= 0) killEnemy(j);
            hit = true;
            break;
          }
        }
        if (hit || b.life <= 0) { scene.remove(b.mesh); bullets.splice(i, 1); }
      } else {
        if (b.mesh.position.distanceTo(camera.position) < 1.5) {
          takeDamage(10);
          spawnExplosion(b.mesh.position, 0xff2244, 6);
          scene.remove(b.mesh); bullets.splice(i, 1);
        } else if (b.life <= 0) {
          scene.remove(b.mesh); bullets.splice(i, 1);
        }
      }
    }
  }

  // ─── PARTICLES ───────────────────────────────────────────────
  function spawnExplosion(pos, color, count) {
    for (var i = 0; i < count; i++) {
      var mesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.1 + Math.random() * 0.2, 4, 4),
        new THREE.MeshStandardMaterial({ color: color, emissive: color, emissiveIntensity: 2, transparent: true, opacity: 1 })
      );
      mesh.position.copy(pos);
      var vel = new THREE.Vector3((Math.random()-0.5)*0.3, (Math.random()-0.5)*0.3, (Math.random()-0.5)*0.3);
      scene.add(mesh);
      particles.push({ mesh: mesh, vel: vel, life: 40 + Math.random() * 30 });
    }
  }

  function updateParticles() {
    for (var i = particles.length - 1; i >= 0; i--) {
      var p = particles[i];
      p.mesh.position.add(p.vel);
      p.vel.multiplyScalar(0.93);
      p.life--;
      p.mesh.material.opacity = p.life / 60;
      p.mesh.scale.multiplyScalar(0.97);
      if (p.life <= 0) { scene.remove(p.mesh); particles.splice(i, 1); }
    }
  }

  // ─── PLAYER ──────────────────────────────────────────────────
  function updatePlayer(dt) {
    var speed = ((keys['ShiftLeft'] || keys['ShiftRight']) && boost > 10) ? BOOST_SPEED : PLAYER_BASE_SPEED;

    if ((keys['ShiftLeft'] || keys['ShiftRight']) && boost > 10) {
      boost = Math.max(0, boost - BOOST_DRAIN);
    } else {
      boost = Math.min(BOOST_MAX, boost + BOOST_REGEN);
    }

    var forward = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
    var right   = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
    var up      = new THREE.Vector3(0, 1, 0);
    var move    = new THREE.Vector3();

    if (keys['KeyW']) move.addScaledVector(forward, speed);
    if (keys['KeyS']) move.addScaledVector(forward, -speed);
    if (keys['KeyA']) move.addScaledVector(right, -speed);
    if (keys['KeyD']) move.addScaledVector(right, speed);
    if (keys['KeyE']) move.addScaledVector(up, speed);
    if (keys['KeyQ']) move.addScaledVector(up, -speed);

    if (keys['Space']) playerVelocity.multiplyScalar(0.80);

    // Gravity zone
    if (gravZoneMesh) {
      var distToGrav = camera.position.distanceTo(gravZoneMesh.position);
      if (distToGrav < GRAVITY_ZONE_SIZE) {
        inGravZone = true;
        gravityYVel -= 0.005;
        playerVelocity.y += gravityYVel;
        oxygen = Math.max(0, oxygen - 0.03);
      } else {
        inGravZone = false;
        if (gravityYVel < 0) gravityYVel = Math.min(0, gravityYVel + 0.01);
      }
    }

    playerVelocity.add(move);
    playerVelocity.multiplyScalar(0.88);
    camera.position.add(playerVelocity);

    camera.position.x = THREE.MathUtils.clamp(camera.position.x, -WORLD_SIZE/2, WORLD_SIZE/2);
    camera.position.y = THREE.MathUtils.clamp(camera.position.y, -WORLD_SIZE/2, WORLD_SIZE/2);
    camera.position.z = THREE.MathUtils.clamp(camera.position.z, -WORLD_SIZE/2, WORLD_SIZE/2);

    oxygen = Math.max(0, oxygen - 0.004);
    if (oxygen <= 0) takeDamage(0.15);
  }

  // ─── MOUSE LOOK ──────────────────────────────────────────────
  var MOUSE_SENS = 0.0015;

  document.addEventListener('mousemove', function(e) {
    if (!gameRunning || gamePaused) return;

    var dx, dy;
    if (pointerLocked) {
      // Pointer lock: use movementX/Y directly
      dx = e.movementX;
      dy = e.movementY;
    } else {
      // Fallback: track absolute mouse position relative to center
      var cx = window.innerWidth / 2;
      var cy = window.innerHeight / 2;
      dx = e.clientX - cx;
      dy = e.clientY - cy;
      // Use small ratio so it doesn't jump
      dx *= 0.3;
      dy *= 0.3;
    }

    yaw   -= dx * MOUSE_SENS;
    pitch -= dy * MOUSE_SENS;
    pitch = Math.max(-Math.PI / 2 + 0.05, Math.min(Math.PI / 2 - 0.05, pitch));

    var q = new THREE.Quaternion();
    q.setFromEuler(new THREE.Euler(pitch, yaw, 0, 'YXZ'));
    camera.quaternion.copy(q);
  });

  // ─── FIRE ────────────────────────────────────────────────────
  function tryFire() {
    if (!gameRunning || gamePaused) return;
    if (reloading || overheated) return;
    if (ammo <= 0) { startReload(); return; }
    var now = Date.now();
    if (now - lastFire < FIRE_RATE) return;
    lastFire = now;
    ammo--;
    heat = Math.min(100, heat + HEAT_PER_SHOT);
    spawnBullet();
    var backward = new THREE.Vector3(0, 0, 1).applyQuaternion(camera.quaternion);
    playerVelocity.addScaledVector(backward, 0.03);
    updateAmmoHUD();
    if (heat >= 100) triggerOverheat();
  }

  function startReload() {
    if (reloading || ammo === MAX_AMMO) return;
    reloading = true;
    reloadMsg.classList.remove('hidden');
    setTimeout(function() {
      ammo = MAX_AMMO;
      reloading = false;
      reloadMsg.classList.add('hidden');
      updateAmmoHUD();
    }, RELOAD_TIME);
  }

  function triggerOverheat() {
    overheated = true;
    overheatMsg.classList.remove('hidden');
    setTimeout(function() {
      overheated = false;
      heat = 0;
      overheatMsg.classList.add('hidden');
    }, 3000);
  }

  // ─── DAMAGE ──────────────────────────────────────────────────
  function takeDamage(amount) {
    health = Math.max(0, health - amount);
    flashEl.style.opacity = '1';
    setTimeout(function() { flashEl.style.opacity = '0'; }, 120);
    if (health <= 0) triggerDeath();
  }

  function triggerDeath() {
    gameRunning = false;
    if (document.exitPointerLock) document.exitPointerLock();
    hudEl.classList.add('hidden');
    endScreenEl.classList.remove('hidden');
    document.getElementById('endTitle').textContent = 'MISSION FAILED';
    document.getElementById('endTitle').style.color = '#ff2244';
    document.getElementById('endSubtitle').textContent = 'You were eliminated in the void.';
    showEndStats();
  }

  function killEnemy(idx) {
    var e = enemies[idx];
    score += e.score;
    kills++;
    spawnExplosion(e.mesh.position, 0xff6600, 18);
    scene.remove(e.mesh);
    e.mesh = null;
    enemies.splice(idx, 1);
    addKillFeed(e.name);
    updateEnemyCount();
    if (enemies.length === 0) triggerWin();
  }

  function triggerWin() {
    gameRunning = false;
    if (document.exitPointerLock) document.exitPointerLock();
    hudEl.classList.add('hidden');
    endScreenEl.classList.remove('hidden');
    document.getElementById('endTitle').textContent = 'MISSION COMPLETE';
    document.getElementById('endTitle').style.color = '#00ff88';
    document.getElementById('endSubtitle').textContent = 'All drones eliminated. The station is clear.';
    showEndStats();
  }

  function showEndStats() {
    document.getElementById('endStats').innerHTML =
      '<div class="end-stat"><div class="end-stat-label">SCORE</div><div class="end-stat-val">' + String(score).padStart(6, '0') + '</div></div>' +
      '<div class="end-stat"><div class="end-stat-label">KILLS</div><div class="end-stat-val">' + kills + '</div></div>' +
      '<div class="end-stat"><div class="end-stat-label">HEALTH</div><div class="end-stat-val">' + Math.round(health) + '%</div></div>';
  }

  function showHitMarker() {
    hitMarker.classList.remove('hidden');
    clearTimeout(hitMarker._t);
    hitMarker._t = setTimeout(function() { hitMarker.classList.add('hidden'); }, 120);
  }

  function addKillFeed(name) {
    var div = document.createElement('div');
    div.className = 'kill-entry';
    div.textContent = '\u26a1 ' + name + ' DESTROYED';
    killFeed.prepend(div);
    setTimeout(function() { if (div.parentNode) div.parentNode.removeChild(div); }, 3500);
    while (killFeed.children.length > 4) killFeed.removeChild(killFeed.lastChild);
  }

  // ─── HUD ─────────────────────────────────────────────────────
  function updateHUD(dt) {
    var hpPct = Math.max(0, health);
    healthBar.style.width = hpPct + '%';
    healthVal.textContent = Math.round(hpPct);
    healthBar.style.background = hpPct < 25
      ? 'linear-gradient(90deg,#ff2244,#ff0000)'
      : hpPct < 50
        ? 'linear-gradient(90deg,#ff8c00,#ffcc00)'
        : 'linear-gradient(90deg,#ff2244,#ff6688)';

    oxygenBar.style.width = Math.max(0, oxygen) + '%';
    oxygenVal.textContent = Math.round(Math.max(0, oxygen));
    boostBar.style.width = Math.max(0, boost) + '%';

    if (!overheated && heat > 0) heat = Math.max(0, heat - HEAT_COOLDOWN * dt);
    heatBar.style.width = heat + '%';

    velDisplay.textContent = (playerVelocity.length() * 60).toFixed(1);
    scoreDisplay.textContent = String(score).padStart(6, '0');
    gravZoneEl.classList.toggle('hidden', !inGravZone);

    drawRadar();
  }

  function updateAmmoHUD() {
    currentAmmoEl.textContent = ammo;
    currentAmmoEl.style.color = ammo <= 5 ? '#ff2244' : ammo <= 10 ? '#ffaa00' : '#fff';
  }

  function updateEnemyCount() {
    enemyCount.textContent = enemies.length;
  }

  // ─── RADAR ───────────────────────────────────────────────────
  function drawRadar() {
    var w = radarCanvas.width, h = radarCanvas.height;
    var cx = w / 2, cy = h / 2, r = w / 2 - 6;
    radarCtx.clearRect(0, 0, w, h);

    radarCtx.fillStyle = 'rgba(0,10,20,0.85)';
    radarCtx.beginPath(); radarCtx.arc(cx, cy, r, 0, Math.PI * 2); radarCtx.fill();

    radarCtx.strokeStyle = 'rgba(0,245,255,0.1)';
    [r * 0.33, r * 0.66].forEach(function(rr) {
      radarCtx.beginPath(); radarCtx.arc(cx, cy, rr, 0, Math.PI * 2); radarCtx.stroke();
    });

    radarCtx.strokeStyle = 'rgba(0,245,255,0.15)';
    radarCtx.beginPath(); radarCtx.moveTo(cx - r, cy); radarCtx.lineTo(cx + r, cy); radarCtx.stroke();
    radarCtx.beginPath(); radarCtx.moveTo(cx, cy - r); radarCtx.lineTo(cx, cy + r); radarCtx.stroke();

    radarCtx.fillStyle = '#00f5ff';
    radarCtx.shadowBlur = 6; radarCtx.shadowColor = '#00f5ff';
    radarCtx.beginPath(); radarCtx.arc(cx, cy, 3, 0, Math.PI * 2); radarCtx.fill();

    var RADAR_RANGE = 120;
    for (var i = 0; i < enemies.length; i++) {
      var e = enemies[i];
      if (!e.mesh) continue;
      var dx = e.mesh.position.x - camera.position.x;
      var dz = e.mesh.position.z - camera.position.z;
      var rx = dx * Math.cos(-yaw) - dz * Math.sin(-yaw);
      var rz = dx * Math.sin(-yaw) + dz * Math.cos(-yaw);
      var bx = cx + (rx / RADAR_RANGE) * r;
      var bz = cy + (rz / RADAR_RANGE) * r;
      if (bx > cx - r && bx < cx + r && bz > cy - r && bz < cy + r) {
        radarCtx.fillStyle = '#ff2244';
        radarCtx.shadowColor = '#ff2244';
        radarCtx.beginPath(); radarCtx.arc(bx, bz, 3, 0, Math.PI * 2); radarCtx.fill();
      }
    }
    radarCtx.shadowBlur = 0;
    radarCtx.strokeStyle = 'rgba(0,245,255,0.3)';
    radarCtx.lineWidth = 1.5;
    radarCtx.beginPath(); radarCtx.arc(cx, cy, r, 0, Math.PI * 2); radarCtx.stroke();
  }

  // ─── SCENE ANIMATION ─────────────────────────────────────────
  function animateScene(dt) {
    for (var i = 0; i < stationParts.length; i++) {
      var p = stationParts[i];
      if (p.userData.rotSpeed) {
        p.rotation.x += p.userData.rotSpeed.x;
        p.rotation.y += p.userData.rotSpeed.y;
        p.rotation.z += p.userData.rotSpeed.z;
      }
    }
    for (var j = 0; j < asteroids.length; j++) {
      var a = asteroids[j];
      if (a.userData.rotSpeed) {
        a.rotation.x += a.userData.rotSpeed.x;
        a.rotation.y += a.userData.rotSpeed.y;
        a.rotation.z += a.userData.rotSpeed.z;
      }
    }
    if (gravZoneMesh) {
      var pulse = 0.5 + Math.sin(Date.now() * 0.003) * 0.5;
      gravZoneMesh.material.opacity = 0.2 + pulse * 0.3;
      gravZoneMesh.rotation.z += dt * 0.5;
    }
  }

  // ─── GAME LOOP ───────────────────────────────────────────────
  function gameLoop() {
    if (!gameRunning && !gamePaused) return;
    animId = requestAnimationFrame(gameLoop);
    var dt = clock.getDelta();
    if (!gamePaused) {
      updatePlayer(dt);
      updateEnemies(dt);
      updateBullets();
      updateParticles();
      animateScene(dt);
      updateHUD(dt);
    }
    renderer.render(scene, camera);
  }

  // ─── INPUT ───────────────────────────────────────────────────
  document.addEventListener('keydown', function(e) {
    keys[e.code] = true;
    if (e.code === 'KeyR' && !reloading && ammo < MAX_AMMO && gameRunning && !gamePaused) startReload();
    if (e.code === 'Escape' && gameRunning) togglePause();
  });
  document.addEventListener('keyup', function(e) { keys[e.code] = false; });

  var mouseHeld = false;
  document.addEventListener('mousedown', function(e) { if (e.button === 0 && gameRunning) { mouseHeld = true; tryFire(); } });
  document.addEventListener('mouseup',   function(e) { if (e.button === 0) mouseHeld = false; });

  setInterval(function() { if (mouseHeld && gameRunning && !gamePaused) tryFire(); }, 30);

  // ─── POINTER LOCK (OPTIONAL) ─────────────────────────────────
  document.addEventListener('pointerlockchange', function() {
    pointerLocked = !!document.pointerLockElement;
    if (!pointerLocked && gameRunning && !gamePaused) togglePause();
  });

  function tryPointerLock() {
    try { document.getElementById('gameCanvas').requestPointerLock(); }
    catch(ex) { /* pointer lock not available, mouse look still works via absolute coords */ }
  }

  // ─── PAUSE ───────────────────────────────────────────────────
  function togglePause() {
    gamePaused = !gamePaused;
    pauseScreenEl.classList.toggle('hidden', !gamePaused);
    if (gamePaused && document.exitPointerLock) document.exitPointerLock();
    else tryPointerLock();
  }

  // ─── START / RESTART ─────────────────────────────────────────
  function startGame() {
    health = 100; oxygen = 100; boost = BOOST_MAX;
    ammo = MAX_AMMO; heat = 0; score = 0; kills = 0;
    reloading = false; overheated = false;
    inGravZone = false; gravityYVel = 0;
    playerVelocity.set(0, 0, 0);
    yaw = 0; pitch = 0;
    camera.position.set(0, 2, 20);
    camera.quaternion.identity();

    for (var i = 0; i < bullets.length; i++) scene.remove(bullets[i].mesh);
    for (var j = 0; j < particles.length; j++) scene.remove(particles[j].mesh);
    bullets = []; particles = [];

    spawnEnemies();
    updateAmmoHUD();
    reloadMsg.classList.add('hidden');
    overheatMsg.classList.add('hidden');

    menuEl.classList.add('hidden');
    endScreenEl.classList.add('hidden');
    pauseScreenEl.classList.add('hidden');
    hudEl.classList.remove('hidden');

    gameRunning = true;
    gamePaused = false;
    clock.start();
    tryPointerLock();
    gameLoop();
  }

  // ─── BUTTON HANDLERS ─────────────────────────────────────────
  startBtn.addEventListener('click', function() {
    initThree();
    startGame();
  });

  restartBtn.addEventListener('click', function() {
    endScreenEl.classList.add('hidden');
    if (animId) cancelAnimationFrame(animId);
    // Reset scene lists for restart
    stationParts = []; asteroids = []; bullets = []; particles = []; enemies = [];
    initThree();
    startGame();
  });

  resumeBtn.addEventListener('click', function() { togglePause(); });

  // ─── RESIZE ──────────────────────────────────────────────────
  window.addEventListener('resize', function() {
    if (!renderer) return;
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

})();
