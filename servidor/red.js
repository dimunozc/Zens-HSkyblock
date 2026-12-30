// Una casa con IPv6 dispone de millones de direcciones: se cuenta por su red (/64), no por cada una
export const conexion = (ip) => {
  if (!ip.includes(':')) return ip
  const [a, b] = ip.split('::')
  const izq = a ? a.split(':') : []
  const der = b ? b.split(':') : []
  const ceros = b === undefined ? [] : Array(Math.max(0, 8 - izq.length - der.length)).fill('0')
  return [...izq, ...ceros, ...der].slice(0, 4).map((g) => g.replace(/^0+(?=.)/, '').toLowerCase()).join(':')
}
