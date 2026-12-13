
import {
  supabase,
  supabaseConfigError
} from '../lib/supabase'

const LEADERBOARD_STORAGE_KEY = 'skillsprint_leaderboard'

function getCachedLeaderboard() {
  const cachedLeaderboard = localStorage.getItem(LEADERBOARD_STORAGE_KEY)

  if (!cachedLeaderboard) {
    return null
  }

  try {
    const leaderboard = JSON.parse(cachedLeaderboard)

    if (!Array.isArray(leaderboard)) {
      localStorage.removeItem(LEADERBOARD_STORAGE_KEY)
      return null
    }

    return leaderboard
  } catch {
    localStorage.removeItem(LEADERBOARD_STORAGE_KEY)
    return null
  }
}

function cacheLeaderboard(leaderboard) {
  localStorage.setItem(
    LEADERBOARD_STORAGE_KEY,
    JSON.stringify(leaderboard)
  )
}

export async function getLeaderboard() {
  const cachedLeaderboard = getCachedLeaderboard()

  if (!supabase) {
    if (cachedLeaderboard) {
      return {
        success: true,
        leaderboard: cachedLeaderboard,
        offline: true
      }
    }

    return {
      success: false,
      error: supabaseConfigError
    }
  }

  try {
    const { data, error } = await supabase
      .from('leaderboard')
      .select('*')
      .order('rank', { ascending: true })

    if (error) {
      throw error
    }

    cacheLeaderboard(data)

    return {
      success: true,
      leaderboard: data
    }
  } catch (error) {
    console.error('Leaderboard fetching failed:', error.message)

    if (cachedLeaderboard) {
      return {
        success: true,
        leaderboard: cachedLeaderboard,
        offline: true
      }
    }

    return {
      success: false,
      error: error.message
    }
  }
}
