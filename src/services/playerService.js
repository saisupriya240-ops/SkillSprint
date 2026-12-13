
import {
  supabase,
  supabaseConfigError
} from '../lib/supabase'

const PLAYER_STORAGE_KEY = 'skillsprint_player_id'
const PLAYER_DATA_KEY = 'skillsprint_player'

// Save player details locally
function savePlayerLocally(player) {
  localStorage.setItem(PLAYER_STORAGE_KEY, player.id)
  localStorage.setItem(PLAYER_DATA_KEY, JSON.stringify(player))
}

function getLocalPlayer(savedId) {
  const cachedPlayer = localStorage.getItem(PLAYER_DATA_KEY)

  if (!cachedPlayer) {
    return null
  }

  try {
    const player = JSON.parse(cachedPlayer)

    if (!player || typeof player !== 'object' || player.id !== savedId) {
      localStorage.removeItem(PLAYER_DATA_KEY)
      return null
    }

    return player
  } catch {
    localStorage.removeItem(PLAYER_DATA_KEY)
    return null
  }
}

// Retrieve saved player
export async function getSavedPlayer() {
  const savedId = localStorage.getItem(PLAYER_STORAGE_KEY)

  if (!savedId) {
    return { success: true, player: null }
  }

  const localPlayer = getLocalPlayer(savedId)

  try {
    if (!supabase) {
      throw new Error(supabaseConfigError)
    }

    const { data, error } = await supabase
      .from('players')
      .select('*')
      .eq('id', savedId)
      .maybeSingle()

    if (error) throw error

    if (data) {
      savePlayerLocally(data)
      return { success: true, player: data, offline: false }
    }

    // Player exists locally but not yet in Supabase
    if (localPlayer) {
      const { data: syncedPlayer, error: syncError } = await supabase
        .from('players')
        .upsert({
          id: localPlayer.id,
          display_name: localPlayer.display_name
        })
        .select()
        .single()

      if (syncError) throw syncError

      savePlayerLocally(syncedPlayer)

      return { success: true, player: syncedPlayer, offline: false }
    }

    localStorage.removeItem(PLAYER_STORAGE_KEY)
    return { success: true, player: null }

  } catch (error) {
    console.warn('Using locally saved player:', error.message)

    if (localPlayer) {
      return { success: true, player: localPlayer, offline: true }
    }

    return { success: false, error: error.message }
  }
}

// Create a new player
export async function createPlayer(displayName) {
  try {
    const name = displayName.trim()

    if (!name) {
      return { success: false, error: 'Name is required' }
    }

    const savedPlayer = await getSavedPlayer()

    if (!savedPlayer.success) {
      return savedPlayer
    }

    if (savedPlayer.player) {
      return {
        success: true,
        player: savedPlayer.player,
        isExisting: true,
        offline: savedPlayer.offline || false
      }
    }

    const newPlayer = {
      id: crypto.randomUUID(),
      display_name: name,
      created_at: new Date().toISOString()
    }

    if (!supabase) {
      savePlayerLocally(newPlayer)

      return {
        success: true,
        player: newPlayer,
        isExisting: false,
        offline: true
      }
    }

    try {
      const { data, error } = await supabase
        .from('players')
        .insert([newPlayer])
        .select()
        .single()

      if (error) throw error

      savePlayerLocally(data)

      return {
        success: true,
        player: data,
        isExisting: false,
        offline: false
      }

    } catch (error) {
      console.warn('Supabase unavailable. Creating player locally:', error.message)

      savePlayerLocally(newPlayer)

      return {
        success: true,
        player: newPlayer,
        isExisting: false,
        offline: true
      }
    }

  } catch (error) {
    return {
      success: false,
      error: error.message
    }
  }
}
