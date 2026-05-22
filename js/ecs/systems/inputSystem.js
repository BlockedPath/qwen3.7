export function inputSystem(game) {
  return function (world, dt) {
    const players = world.query(['InputReceiver', 'Velocity']);
    for (const eid of players) {
      const input = world.getComponent(eid, 'InputReceiver');
      const vel = world.getComponent(eid, 'Velocity');
      const perks = world.getComponent(eid, 'PerkModifier');
      const speedMult = perks ? perks.moveSpeedMultiplier : 1;
      const baseSpeed = 180;

      let mx = 0, my = 0;
      if (game.input.isDown('KeyW')) my -= 1;
      if (game.input.isDown('KeyS')) my += 1;
      if (game.input.isDown('KeyA')) mx -= 1;
      if (game.input.isDown('KeyD')) mx += 1;

      if (mx !== 0 || my !== 0) {
        const len = Math.sqrt(mx * mx + my * my);
        mx /= len;
        my /= len;
      }

      vel.vx = mx * baseSpeed * speedMult;
      vel.vy = my * baseSpeed * speedMult;

      input.moveX = mx;
      input.moveY = my;

      const pos = world.getComponent(eid, 'Position');
      input.aimX = game.input.mouseX - game.canvas.width / 2 + pos.x;
      input.aimY = game.input.mouseY - game.canvas.height / 2 + pos.y;
      input.shooting = game.input.mouseDown;

      const rot = world.getComponent(eid, 'Rotation');
      if (rot) {
        rot.angle = Math.atan2(input.aimY - pos.y, input.aimX - pos.x);
      }
    }
  };
}
