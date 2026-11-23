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

// Construye un JWT de prueba (payload real, sin firma) con el claim `exp`.
// Por defecto expira en 1 hora; se puede forzar un `exp` (segundos) pasado.
export function makeJwt(payload = {}) {
  const encode = (obj) =>
    btoa(JSON.stringify(obj)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
  return `${encode({ alg: 'none' })}.${encode({
    exp: Math.floor(Date.now() / 1000) + 3600,
    ...payload,
  })}.firma`
}

// Sesión en el formato que persiste AuthContext: { token, refreshToken, user }.
export function makeSession({ nombre = 'Ana', email = 'ana@test.com', rol = 'usuario', exp } = {}) {
  return {
    token: makeJwt(exp !== undefined ? { exp } : {}),
    refreshToken: `refresh-${email}`,
    user: { id: 1, nombre, email, rol },
  }
}

// Mock de fetch agnóstico del framework: enruta por método + fragmento de URL
// y responde con objetos con forma de Response ({ ok, status, json() }).
// Rutas: { method, path, status?, body?, networkError? } o body como función.
export function createFetchMock(routes = []) {
  const calls = []
  const fetchMock = (url, options = {}) => {
    const method = (options.method || 'GET').toUpperCase()
    let body
    if (options.body !== undefined) {
      try {
        body = JSON.parse(options.body)
      } catch {
        body = options.body
      }
    }
    const call = {
      url: String(url),
      method,
      body,
      headers: options.headers || {},
    }
    calls.push(call)

    const route = routes.find((r) => r.method === method && call.url.includes(r.path))
    if (!route) {
      return Promise.resolve(
        makeResponse(404, {
          status: 404,
          error: 'Not Found',
          message: `Ruta no mockeada: ${method} ${call.url}`,
        })
      )
    }
    if (route.networkError) {
      return Promise.reject(new TypeError('Failed to fetch'))
    }
    const status = route.status ?? 200
    const bodyOrFactory = route.body
    const responseBody =
      typeof bodyOrFactory === 'function' ? bodyOrFactory(call) : bodyOrFactory
    return Promise.resolve(makeResponse(status, responseBody))
  }
  fetchMock.calls = calls
  fetchMock.callsTo = (path) => calls.filter((c) => c.url.includes(path))
  fetchMock.wasCalled = (path) => fetchMock.callsTo(path).length > 0
  return fetchMock
}

function makeResponse(status, body) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: () => Promise.resolve(body ?? null),
    text: () => Promise.resolve(body == null ? '' : JSON.stringify(body)),
  }
}
