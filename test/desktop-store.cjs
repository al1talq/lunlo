// JSON lines adapter for desktop_smoke.py. No Electron or OS launch code.
const { createInterface } = require('node:readline')
const { join } = require('node:path')
const { createStore } = require(join(process.argv[2], 'native/store.cjs'))
const { serve } = require(join(process.argv[2], 'host.cjs'))

const dir = process.argv[3]
const document = join(dir, 'Worksheet.pdf')
const store = createStore({
  dir,
  choose: async kind => kind === 'file' ? document : null,
  launch: async (kind, target) => {
    process.stdout.write(JSON.stringify({ launch: kind }) + '\n')
    if (kind !== 'url' || target !== 'https://example.invalid/lesson') {
      throw new Error('Unexpected launch request')
    }
  },
})

async function run() {
  for await (const line of createInterface({ input: process.stdin })) {
    const [method, ...args] = JSON.parse(line)
    try {
      if (method === 'asset') {
        const response = await serve({ method: 'GET', url: 'lunlo://study' + args[0] })
        const headers = Object.fromEntries(response.headers)
        const body = Buffer.from(await response.arrayBuffer()).toString('base64')
        process.stdout.write(JSON.stringify({ value: { status: response.status, headers, body } }) + '\n')
        continue
      }
      if (!['load', 'save', 'register', 'pick', 'open', 'forget'].includes(method)) {
        throw new Error('Unknown method')
      }
      const value = await store[method](...args)
      process.stdout.write(JSON.stringify({ value }) + '\n')
    } catch (error) {
      process.stdout.write(JSON.stringify({ error: error.message }) + '\n')
    }
  }
}

run().catch(error => {
  console.error(error)
  process.exitCode = 1
})
