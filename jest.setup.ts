import '@testing-library/jest-dom'

// Polyfill minimal Web Fetch API (Request, Response) for jsdom test environment.
// jsdom does not provide these; we implement just enough for route handler tests.
if (typeof global.Response === 'undefined') {
  class MinimalResponse {
    private _body: unknown
    public status: number
    public ok: boolean
    public headers: Map<string, string>

    constructor(body?: BodyInit | null, init?: ResponseInit) {
      this.status = init?.status ?? 200
      this.ok = this.status >= 200 && this.status < 300
      this.headers = new Map()
      this._body = body
    }

    async json() {
      if (typeof this._body === 'string') return JSON.parse(this._body)
      return this._body
    }

    async text() {
      return String(this._body ?? '')
    }

    static json(data: unknown, init?: ResponseInit) {
      const r = new MinimalResponse(JSON.stringify(data), init)
      r._body = data
      return r
    }
  }
  ;(global as any).Response = MinimalResponse
}

if (typeof global.Request === 'undefined') {
  class MinimalRequest {
    public url: string
    public method: string
    private _body: FormData | string | null

    constructor(url: string, init?: RequestInit) {
      this.url = url
      this.method = init?.method ?? 'GET'
      this._body = (init?.body as FormData | string | null) ?? null
    }

    async formData(): Promise<FormData> {
      if (this._body instanceof FormData) return this._body
      return new FormData()
    }

    async json() {
      return JSON.parse(this._body as string)
    }

    async text() {
      return String(this._body ?? '')
    }
  }
  ;(global as any).Request = MinimalRequest
}

// Mock undici to prevent import errors in jsdom test environment
jest.mock('undici', () => ({}), { virtual: true })
jest.mock('undici/lib/web/fetch', () => ({}), { virtual: true })

// Polyfill Blob/File methods not implemented in jsdom
if (typeof Blob !== 'undefined' && !Blob.prototype.arrayBuffer) {
  Blob.prototype.arrayBuffer = function (): Promise<ArrayBuffer> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(reader.result as ArrayBuffer)
      reader.onerror = () => reject(reader.error)
      reader.readAsArrayBuffer(this)
    })
  }
}

if (typeof Blob !== 'undefined' && !Blob.prototype.text) {
  Blob.prototype.text = function (): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(reader.result as string)
      reader.onerror = () => reject(reader.error)
      reader.readAsText(this)
    })
  }
}
