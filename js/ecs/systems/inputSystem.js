export function inputSystem(game) {
  return function (world, dt) {
    const players = world.query(['InputReceiver', 'Velocity']);
    for (const eid of players) {
      const input = world.getComponent(eid, 'InputReceiver');
      const vel = world.getComponent(eid, 'Velocity');
      const perks = world.getComponent(eid, 'PerkModifier');
      const speedMult = perks ? perks.moveSpeedMultiplier : 1;
      const baseSpeed = 200;

      let mx = 0, my = 0;
      if (game.input.isDown('KeyW')) my -= 1;
      if (game.input.isDown('KeyS')) my += 1;
      if (game.input.isDown('KeyA')) mx -= 1;
      if (game.input.isDown('KeyD')) mx += 1;

      if (mx !== 0 || my !== 0) {
        const len = Math.sqrt(mx * mx + my * my);
        mx /= len;
        my /= len;
        const targetVx = mx * baseSpeed * speedMult;
        const targetVy = my * baseSpeed * speedMult;
        const accel = 1 - Math.exp(-14 * dt);
        vel.vx += (targetVx - vel.vx) * accel;
        vel.vy += (targetVy - vel.vy) * accel;
      } else {
        const friction = Math.exp(-12 * dt);
        vel.vx *= friction;
        vel.vy *= friction;
        if (Math.abs(vel.vx) < 1) vel.vx = 0;
        if (Math.abs(vel.vy) < 1) vel.vy = 0;
      }

      input.moveX = vel.vx > 5 ? 1 : vel.vx < -5 ? -1 : 0;
      input.moveY = vel.vy > 5 ? 1 : vel.vy < -5 ? -1 : 0;

      const worldMouseX = game.input.mouseX + game.camera.x - game.canvas.width / 2 - game.camera.shakeX;
      const worldMouseY = game.input.mouseY + game.camera.y - game.canvas.height / 2 - game.camera.shakeY;
      input.aimX = worldMouseX;
      input.aimY = worldMouseY;
      input.shooting = game.input.mouseDown;

      const pos = world.getComponent(eid, 'Position');
      const rot = world.getComponent(eid, 'Rotation');
      if (rot && pos) {
        rot.angle = Math.atan2(worldMouseY - pos.y, worldMouseX - pos.x);
      }
    }
  };
}
