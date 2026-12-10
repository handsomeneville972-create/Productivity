export function normalizeKEPhone(input:string): string | null {
  let p = input.replace(/[\s\-\(\)]/g,'')
  if(p.startsWith('0')) p = '+254' + p.slice(1)
  else if(p.startsWith('254')) p = '+' + p
  else if(p.startsWith('+254')) p = p
  else if(p.startsWith('+')) {
    // keep as is, but only allow +254
  } else {
    // If 7 or 1 prefix without 0, assume Kenyan
    if(/^[17]\d{8}$/.test(p)) p = '+254' + p
  }
  return /^\+254[17]\d{8}$/.test(p) ? p : null
}
