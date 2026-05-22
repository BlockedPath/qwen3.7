import { describe, it, assert } from './test.js';
import { Input } from './input.js';

describe('Input', () => {
  it('tracks key state', () => {
    const input = new Input(document.createElement('canvas'));
    input._onKeyDown({ code: 'KeyW', preventDefault() {} });
    assert(input.isDown('KeyW') === true);
    input._onKeyUp({ code: 'KeyW', preventDefault() {} });
    assert(input.isDown('KeyW') === false);
  });

  it('tracks mouse position', () => {
    const canvas = document.createElement('canvas');
    canvas.width = 800; canvas.height = 600;
    const input = new Input(canvas);
    input._onMouseMove({ clientX: 100, clientY: 200 });
    assert(input.mouseX === 100 && input.mouseY === 200);
  });

  it('tracks mouse button state', () => {
    const input = new Input(document.createElement('canvas'));
    assert(input.mouseDown === false);
    input._onMouseDown({ button: 0, preventDefault() {} });
    assert(input.mouseDown === true);
    input._onMouseUp({ button: 0, preventDefault() {} });
    assert(input.mouseDown === false);
  });

  it('detects key just-pressed', () => {
    const input = new Input(document.createElement('canvas'));
    input._onKeyDown({ code: 'KeyR', preventDefault() {} });
    assert(input.justPressed('KeyR') === true);
    input.update();
    assert(input.justPressed('KeyR') === false);
    assert(input.isDown('KeyR') === true);
  });
});
