// Integration test for the built SeelD site. Use HTTPS like production, including
// the upgrade-insecure-requests policy, and apply the actual static rewrites.
import { preview } from 'vite'
import { readFileSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'

const config = JSON.parse(readFileSync('vercel.json', 'utf8'))
const route = path => config.rewrites.find(r => r.source === path)?.destination
assert.equal(route('/inscomp'), '/inscomp/index.html')
assert.equal(route('/inscomp/data/catalog.json'), '/api/inscomp-catalog')
const fixtures = readFileSync('e2e/inscomp/test-catalog.json')
const headers = config.headers.find(r => r.source === '/(.*)').headers
const temp = mkdtempSync(join(tmpdir(), 'inscomp-ci-'))
let https
try {
  const key = join(temp, 'key.pem'), cert = join(temp, 'cert.pem')
  execFileSync('openssl', ['req','-x509','-nodes','-days','1','-newkey','rsa:2048','-keyout',key,'-out',cert,'-subj','/CN=localhost','-addext','subjectAltName=IP:127.0.0.1'], {stdio:'ignore'})
  https = { key: readFileSync(key), cert: readFileSync(cert) }
} finally {
  rmSync(temp, {recursive:true, force:true})
}

await preview({
  configFile: false, publicDir: false, build: { outDir: 'dist' },
  preview: { host: '127.0.0.1', port: 4184, strictPort: true, https },
  plugins: [{
    name: 'inscomp-test-routing',
    configurePreviewServer(server) {
      server.middlewares.use((req,res,next)=>{
        const path = req.url.split('?')[0]
        for (const {key,value} of headers) res.setHeader(key,value)
        if (path === '/inscomp/data/catalog.json') {
          if (req.method !== 'GET') { res.statusCode = 405; res.end(); return }
          res.setHeader('Content-Type','application/json; charset=utf-8')
          res.end(fixtures)
          return
        }
        if (path === '/inscomp') req.url = route(path)
        next()
      })
    }
  }]
})
