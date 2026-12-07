import './style.css'
import { platform } from './platform/bridge'
import { saveManager } from './save/saveManager'
import { setLang } from './ui/i18n'
import { audio } from './audio/audio'

// Order matters: Bridge -> language -> saves -> only then the 3D engine is loaded.
async function boot() {
  await platform.init()
  const save = await saveManager.load()
  // English is the main language: the game starts in English until the player picks another one in the settings
  await setLang(save.settings.lang || 'en')
  void audio.init(save.settings.music, save.settings.sfx, platform.isAudioEnabled)
  const { Game } = await import('./game')
  const game = new Game(save)
  await game.start()
  document.getElementById('boot')?.remove()
  // first playable frame is on screen
  platform.gameReady()
}
boot().catch((e) => console.error(e))
