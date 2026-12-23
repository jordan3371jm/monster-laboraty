import { t } from './i18n'

/** A message over the whole screen with a "Try again" button (reloads the page): the game could not start, or the
 *  graphics card stopped answering. Uses the boot screen's look; hideFail takes it away if the graphics come back. */
export function showFail(message: string) {
  let b = document.getElementById('boot')
  if (b?.querySelector('.boot-fail')) return
  if (!b) { b = document.createElement('div'); b.id = 'boot'; document.body.append(b) }
  b.classList.add('failed')
  const box = document.createElement('div'), p = document.createElement('p'), again = document.createElement('button')
  box.className = 'boot-fail'
  p.textContent = message
  again.type = 'button'; again.textContent = t('retry')
  again.addEventListener('click', () => location.reload())
  box.append(p, again)
  b.append(box)
}
export function hideFail() { document.getElementById('boot')?.remove() }
