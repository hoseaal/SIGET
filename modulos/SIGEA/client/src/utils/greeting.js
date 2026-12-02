export function getGreeting (name) {
  const hour = new Date().getHours()
  const salutation = hour < 12 ? 'Buenos días' : hour < 19 ? 'Buenas tardes' : 'Buenas noches'
  return name ? `${salutation}, ${name}` : salutation
}
