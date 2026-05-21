const { initializeApp } = require('firebase/app')
const { getFirestore, collection, addDoc, getDocs, deleteDoc } = require('firebase/firestore')
const { concepts } = require('../data/concepts')
const { readFileSync } = require('fs')
const path = require('path')

// Load .env.local manually — Node doesn't load it automatically
const envPath = path.resolve(__dirname, '../.env.local')
const envFile = readFileSync(envPath, 'utf-8')
const env = Object.fromEntries(
  envFile
    .split('\n')
    .filter(line => line.includes('=') && !line.startsWith('#'))
    .map(line => {
      const idx = line.indexOf('=')
      return [line.slice(0, idx).trim(), line.slice(idx + 1).trim()]
    })
)

const app = initializeApp({
  apiKey: env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: env.NEXT_PUBLIC_FIREBASE_APP_ID,
})

const db = getFirestore(app)

async function seed() {
  const col = collection(db, 'concepts')

  const existing = await getDocs(col)
  await Promise.all(existing.docs.map(d => deleteDoc(d.ref)))
  console.log(`Cleared ${existing.docs.length} existing concepts.`)

  for (const concept of concepts) {
    await addDoc(col, concept)
    console.log(`  + ${concept.name}`)
  }

  console.log(`\nSeeded ${concepts.length} concepts successfully.`)
  process.exit(0)
}

seed().catch(err => {
  console.error('Seed failed:', err.message)
  process.exit(1)
})
