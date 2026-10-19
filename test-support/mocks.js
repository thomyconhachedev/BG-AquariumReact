// Utilidades de prueba (mocks / spies) agnósticas del framework.
// Funcionan tanto con Jasmine (Karma) como con Vitest, para que los mismos
// archivos *.test.jsx puedan ejecutarse en ambos entornos.

// Crea un spy/stub con contador de llamadas y argumentos registrados.
export function createSpy(impl) {
  const spy = function (...args) {
    spy.calls.push(args)
    return impl ? impl(...args) : undefined
  }
  spy.calls = []
  spy.callCount = () => spy.calls.length
  spy.wasCalled = () => spy.calls.length > 0
  spy.lastArgs = () => spy.calls[spy.calls.length - 1]
  return spy
}

// Mock en memoria de localStorage / sessionStorage (API Web Storage).
export function createStorageMock(initial = {}) {
  const store = new Map(
    Object.entries(initial).map(([key, value]) => [key, String(value)])
  )
  return {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => {
      store.set(key, String(value))
    },
    removeItem: (key) => {
      store.delete(key)
    },
    clear: () => store.clear(),
    key: (index) => Array.from(store.keys())[index] ?? null,
    get length() {
      return store.size
    },
  }
}
