export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.justPressedKeys = new Set();
    this.mouseX = 0;
    this.mouseY = 0;
    this.mouseDown = false;
    this.mouseJustPressed = false;
    this.canvas = canvas;

    this._onKeyDown = this._onKeyDown.bind(this);
    this._onKeyUp = this._onKeyUp.bind(this);
    this._onMouseMove = this._onMouseMove.bind(this);
    this._onMouseDown = this._onMouseDown.bind(this);
    this._onMouseUp = this._onMouseUp.bind(this);

    if (canvas.addEventListener) {
      window.addEventListener('keydown', this._onKeyDown);
      window.addEventListener('keyup', this._onKeyUp);
      canvas.addEventListener('mousemove', this._onMouseMove);
      canvas.addEventListener('mousedown', this._onMouseDown);
      canvas.addEventListener('mouseup', this._onMouseUp);
      canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    }
  }

  _onKeyDown(e) {
    e.preventDefault();
    if (!this.keys.has(e.code)) {
      this.justPressedKeys.add(e.code);
    }
    this.keys.add(e.code);
  }

  _onKeyUp(e) {
    e.preventDefault();
    this.keys.delete(e.code);
  }

  _onMouseMove(e) {
    const rect = this.canvas.getBoundingClientRect();
    this.mouseX = e.clientX - rect.left;
    this.mouseY = e.clientY - rect.top;
  }

  _onMouseDown(e) {
    e.preventDefault();
    if (e.button === 0) {
      this.mouseDown = true;
      this.mouseJustPressed = true;
    }
  }

  _onMouseUp(e) {
    e.preventDefault();
    if (e.button === 0) this.mouseDown = false;
  }

  isDown(code) {
    return this.keys.has(code);
  }

  justPressed(code) {
    return this.justPressedKeys.has(code);
  }

  update() {
    this.justPressedKeys.clear();
    this.mouseJustPressed = false;
  }

  destroy() {
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    this.canvas.removeEventListener('mousemove', this._onMouseMove);
    this.canvas.removeEventListener('mousedown', this._onMouseDown);
    this.canvas.removeEventListener('mouseup', this._onMouseUp);
  }
}
