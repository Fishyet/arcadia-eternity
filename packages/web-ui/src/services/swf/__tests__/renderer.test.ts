import { Blob } from 'node:buffer'
import { runInNewContext } from 'node:vm'
import { expect, it, vi } from 'vitest'
import playerDocument from '../swf-player.html?raw'
import { installedRuffleBytes } from './runtimeFixture'

const script = new DOMParser().parseFromString(playerDocument, 'text/html').querySelector('script')!.textContent

async function loadPlayer(preferCanvas: boolean) {
  const requestAdapter = vi.fn()
  const runtime = Object.fromEntries(
    Object.keys(__RUFFLE_RUNTIME_SHA256__).map(name => [
      name,
      name.endsWith('.wasm') ? new ArrayBuffer(8) : installedRuffleBytes(`https://fixture.test/${name}`).buffer,
    ]),
  )
  const blobs: Blob[] = []
  const load = vi.fn()
  const revokeObjectURL = vi.fn()
  const player = Object.assign(document.createElement('div'), {
    ruffle: () => ({ load, resume: vi.fn(), suspend: vi.fn() }),
    armEffect: vi.fn(),
    setState: vi.fn(),
    getAvailableStates: () => ['待机'],
  })
  const frame = new EventTarget()
  const doc = document.implementation.createHTMLDocument()
  doc.body.id = 'player'
  doc.head.append = () => {
    Object.assign(frame, { RufflePlayer: { newest: () => ({ createPlayer: () => player }) } })
  }
  runInNewContext(script, {
    window: frame,
    parent: window,
    document: doc,
    navigator: { gpu: { requestAdapter } },
    ArrayBuffer,
    Blob,
    TextDecoder,
    URL: { createObjectURL: (blob: Blob) => `blob:${blobs.push(blob)}`, revokeObjectURL },
    performance,
    setTimeout,
    clearTimeout,
  })
  const port = { start: vi.fn(), postMessage: vi.fn(), onmessage: vi.fn() }
  frame.dispatchEvent(
    new MessageEvent('message', {
      source: window,
      data: { type: 'arcadia-swf-connect', preferCanvas },
      ports: [port as unknown as MessagePort],
    }),
  )
  const bytes = { container: new ArrayBuffer(8), movie: new ArrayBuffer(8) }
  await port.onmessage({ data: { type: 'load', v: 1, instance: 'test', seq: 1, task: 1, bytes, runtime } })
  expect(port.postMessage).toHaveBeenCalledWith(expect.objectContaining({ type: 'ready' }))
  expect(requestAdapter).not.toHaveBeenCalled()
  return { options: load.mock.calls[0][0], port, frame, player, revokeObjectURL }
}

it.each([
  [false, 'webgl'],
  [true, 'canvas'],
] as const)('loads the isolated player with preferCanvas=%s using %s', async (preferCanvas, preferredRenderer) => {
  expect((await loadPlayer(preferCanvas)).options).toMatchObject({ preferredRenderer, wmode: 'transparent' })
})

it('releases isolated VFX URLs after completion and stop', async () => {
  const { port, frame, player, revokeObjectURL } = await loadPlayer(false)
  const command = { v: 1, instance: 'test', task: 1 }
  const play = { ...command, type: 'play', state: '必杀', effect: new ArrayBuffer(8) }
  revokeObjectURL.mockClear()
  await port.onmessage({ data: { ...play, seq: 2 } })
  const first = player.armEffect.mock.calls[0][0]
  frame.dispatchEvent(
    new MessageEvent('message', {
      source: frame as unknown as Window,
      data: { instanceId: 'test', state: '必杀', type: 'animationComplete' },
    }),
  )
  expect(revokeObjectURL.mock.calls).toEqual([[first]])
  await port.onmessage({ data: { ...play, seq: 3 } })
  const second = player.armEffect.mock.calls[1][0]
  await port.onmessage({ data: { ...command, type: 'stop', seq: 4 } })
  expect(revokeObjectURL.mock.calls).toEqual([[first], [second]])
})
