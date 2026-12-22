const browserTheme=matchMedia('(prefers-color-scheme: dark)')
async function applyTheme(){
  const {theme='Browser'}=await chrome.storage.local.get('theme')
  document.documentElement.classList.toggle('dark',theme==='Dark'||theme==='Browser'&&browserTheme.matches)
}
browserTheme.addEventListener('change',applyTheme)
chrome.storage.local.onChanged.addListener(changes=>{if(changes.theme)void applyTheme()})
void applyTheme()
