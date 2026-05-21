import { collection, getDocs, query, where } from 'firebase/firestore'
import { db } from '@/lib/firebase.js'

/**
 * Fetches all stoic concepts from Firestore.
 * @returns {Promise<{ok: boolean, data?: Array<Object>, error?: string}>}
 */
export async function getConcepts() {
  try {
    const snapshot = await getDocs(collection(db, 'concepts'))
    const data = snapshot.docs.map(d => ({ id: d.id, ...d.data() }))
    return { ok: true, data }
  } catch (err) {
    return { ok: false, error: err.message }
  }
}

/**
 * Fetches a single concept by its slug.
 * @param {string} slug - The URL-safe concept identifier
 * @returns {Promise<{ok: boolean, data?: Object, error?: string}>}
 */
export async function getConceptBySlug(slug) {
  try {
    const q = query(collection(db, 'concepts'), where('slug', '==', slug))
    const snapshot = await getDocs(q)
    if (snapshot.empty) return { ok: false, error: 'Concept not found' }
    const d = snapshot.docs[0]
    return { ok: true, data: { id: d.id, ...d.data() } }
  } catch (err) {
    return { ok: false, error: err.message }
  }
}

/**
 * Fetches concepts whose slugs are in the given array.
 * @param {string[]} slugs
 * @returns {Promise<{ok: boolean, data?: Array<Object>, error?: string}>}
 */
export async function getConceptsBySlugs(slugs) {
  if (!Array.isArray(slugs) || slugs.length === 0) return { ok: true, data: [] }
  try {
    const q = query(collection(db, 'concepts'), where('slug', 'in', slugs))
    const snapshot = await getDocs(q)
    const data = snapshot.docs.map(d => ({ id: d.id, ...d.data() }))
    return { ok: true, data }
  } catch (err) {
    return { ok: false, error: err.message }
  }
}
