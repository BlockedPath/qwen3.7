export class World {
  constructor() {
    this.nextId = 0;
    this.entities = new Set();
    this.components = new Map();
    this.systems = [];
    this.destroyQueue = [];
  }

  createEntity() {
    const id = this.nextId++;
    this.entities.add(id);
    return id;
  }

  addComponent(entityId, typeName, data) {
    if (!this.components.has(typeName)) {
      this.components.set(typeName, new Map());
    }
    this.components.get(typeName).set(entityId, data);
  }

  getComponent(entityId, typeName) {
    const compMap = this.components.get(typeName);
    return compMap ? compMap.get(entityId) : undefined;
  }

  removeComponent(entityId, typeName) {
    const compMap = this.components.get(typeName);
    if (compMap) compMap.delete(entityId);
  }

  hasComponent(entityId, typeName) {
    const compMap = this.components.get(typeName);
    return compMap ? compMap.has(entityId) : false;
  }

  query(typeNames) {
    if (typeNames.length === 0) return [];
    const first = this.components.get(typeNames[0]);
    if (!first) return [];

    const candidates = [];
    for (const entityId of first.keys()) {
      if (!this.entities.has(entityId)) continue;
      let hasAll = true;
      for (let i = 1; i < typeNames.length; i++) {
        if (!this.hasComponent(entityId, typeNames[i])) {
          hasAll = false;
          break;
        }
      }
      if (hasAll) candidates.push(entityId);
    }
    return candidates;
  }

  addSystem(name, updateFn) {
    this.systems.push({ name, updateFn });
  }

  queueDestruction(entityId) {
    this.destroyQueue.push(entityId);
  }

  destroyEntity(entityId) {
    this.entities.delete(entityId);
    for (const compMap of this.components.values()) {
      compMap.delete(entityId);
    }
  }

  _processDestruction() {
    for (const entityId of this.destroyQueue) {
      this.destroyEntity(entityId);
    }
    this.destroyQueue.length = 0;
  }

  update(dt) {
    for (const system of this.systems) {
      system.updateFn(this, dt);
    }
    this._processDestruction();
  }
}
