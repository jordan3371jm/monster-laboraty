import './style.css'
import { platform } from './platform/bridge'
import { saveManager } from './save/saveManager'
import { setLang, t } from './ui/i18n'
import { audio } from './audio/audio'

// Order matters: Bridge -> language -> saves -> only then the 3D engine is loaded.
// The loading progress is reported to the platform's loading screen at every step (Bridge startup order).
async function boot() {
  await platform.init()
  platform.loadingProgress(10)
  const save = await saveManager.load()
  platform.loadingProgress(25)
  // the player's own choice in the settings first, else the platform's language (rule 3.4.2); English is the
  // default and the fallback for any language the game does not have
  await setLang(save.settings.lang || platform.language)
  platform.loadingProgress(35)
  void audio.init(save.settings.music, save.settings.sfx, platform.isAudioEnabled)
  // the 3D engine and the game: the biggest part of the download
  const { Game } = await import('./game')
  platform.loadingProgress(80)
  const game = new Game(save)
  platform.loadingProgress(92)
  await game.start()
  platform.loadingProgress(100)
  document.getElementById('boot')?.remove()
  // first playable frame is on screen
  platform.gameReady()
}
boot().catch((e) => {
  console.error(e)
  // let the platform's loading screen go, so the message below can be seen
  platform.loadingProgress(100)
  // the game could not start (no 3D graphics in this browser, or a network failure): say so with a way to
  // try again, instead of a loading bar that never ends
  const b = document.getElementById('boot')
  if (!b || b.querySelector('.boot-fail')) return
  b.classList.add('failed')
  const box = document.createElement('div'), p = document.createElement('p'), again = document.createElement('button')
  box.className = 'boot-fail'
  p.textContent = t('bootFail')
  again.type = 'button'; again.textContent = t('retry')
  again.addEventListener('click', () => location.reload())
  box.append(p, again)
  b.append(box)
})
