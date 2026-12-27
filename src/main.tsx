// Keep the initial HTML paint independent of React, the app stylesheet and game code.
void import('./open').catch(() => {
  const button = document.querySelector<HTMLButtonElement>('#k-boot button')
  if (button) button.hidden = false
})
