import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { createStore, defaultState, resolveGatewayBaseUrl, resolveHome, sanitizeTenantId } from '../lib/store.js'

test('centralized gateway URL and tenant-scoped home resolution', () => {
  assert.equal(resolveGatewayBaseUrl({}), 'http://127.0.0.1:4000')
  assert.equal(
    resolveGatewayBaseUrl({ XWORKMATE_LLM_GATEWAY_URL: 'https://llm.svc.plus/' }),
    'https://llm.svc.plus',
  )
  assert.equal(defaultState({ LITELLM_BASE_URL: 'http://10.0.0.5:4000' }).litellm.baseUrl, 'http://10.0.0.5:4000')
  assert.equal(sanitizeTenantId('../evil/tenant'), '.._evil_tenant')
  assert.equal(
    resolveHome({ XWORKMATE_WORKSPACES_ROOT: '/mnt/xworkmate', XWORKMATE_TENANT_ID: 'alice@svc.plus' }),
    '/mnt/xworkmate/tenants/alice_svc.plus',
  )
})

test('readKey falls back to admin-injected tenant virtual key env without touching disk', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'dsh-litellm-mt-'))
  try {
    const store = createStore(root)
    assert.equal(await store.readKey({}), null)
    assert.equal(
      await store.readKey({ XWORKMATE_TENANT_VIRTUAL_KEY: 'sk-xw-tenant-test' }),
      'sk-xw-tenant-test',
    )
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})
