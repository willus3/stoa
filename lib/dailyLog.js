import { doc, getDoc, setDoc, updateDoc, serverTimestamp } from 'firebase/firestore'
import { db } from '@/lib/firebase.js'

/** @returns {string} Today's local date as YYYY-MM-DD */
function todayId() {
  const d = new Date()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${m}-${day}`
}

/**
 * Fetches today's daily log document.
 * @returns {Promise<{ok: boolean, data?: Object|null, error?: string}>}
 */
export async function getTodayLog() {
  try {
    const ref = doc(db, 'dailyLogs', todayId())
    const snap = await getDoc(ref)
    return { ok: true, data: snap.exists() ? snap.data() : null }
  } catch (err) {
    return { ok: false, error: err.message }
  }
}

/**
 * Creates today's daily log with the two selected concept slugs.
 * Uses merge:true so future fields added by other features are preserved.
 * @param {[string, string]} slugs
 * @returns {Promise<{ok: boolean, error?: string}>}
 */
export async function initTodayLog(slugs) {
  try {
    const ref = doc(db, 'dailyLogs', todayId())
    await setDoc(ref, { morningConcepts: slugs, morningCompletedAt: null }, { merge: true })
    return { ok: true }
  } catch (err) {
    return { ok: false, error: err.message }
  }
}

/**
 * Records morning routine completion with a server-side timestamp.
 * @returns {Promise<{ok: boolean, error?: string}>}
 */
export async function completeMorning() {
  try {
    const ref = doc(db, 'dailyLogs', todayId())
    await updateDoc(ref, { morningCompletedAt: serverTimestamp() })
    return { ok: true }
  } catch (err) {
    return { ok: false, error: err.message }
  }
}

/**
 * Saves the daytime log entries for today.
 * Uses merge:true so morning fields are preserved even if no morning routine was done.
 * @param {{ slug: string, comment: string }[]} entries
 * @returns {Promise<{ok: boolean, error?: string}>}
 */
export async function saveDaytimeEntries(entries) {
  try {
    const ref = doc(db, 'dailyLogs', todayId())
    await setDoc(
      ref,
      { daytimeEntries: entries, daytimeUpdatedAt: serverTimestamp() },
      { merge: true }
    )
    return { ok: true }
  } catch (err) {
    return { ok: false, error: err.message }
  }
}

/**
 * Saves the evening reflection for today.
 * Uses merge:true so daytime and morning fields are preserved.
 * @param {{ wentWell: { text: string, concepts: string[] }, couldImprove: { text: string, concepts: string[] } }} reflection
 * @returns {Promise<{ok: boolean, error?: string}>}
 */
export async function saveEveningReflection(reflection) {
  try {
    const ref = doc(db, 'dailyLogs', todayId())
    await setDoc(
      ref,
      { eveningReflection: reflection, eveningUpdatedAt: serverTimestamp() },
      { merge: true }
    )
    return { ok: true }
  } catch (err) {
    return { ok: false, error: err.message }
  }
}
