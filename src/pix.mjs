// Build a Pix BR Code (Banco Central "Manual de Padrões para Iniciação do Pix") without an API call.

const campo = (id, valor) => `${id}${String(valor.length).padStart(2, '0')}${valor}`;
const ascii = (texto, maximo) => texto.normalize('NFD').replace(/[^\x20-\x7E]/g, '').toUpperCase().slice(0, maximo);

// CRC16-CCITT (poly 0x1021, init 0xFFFF), as required for field 63.
export function crc16(texto) {
  let crc = 0xFFFF;
  for (const byte of new TextEncoder().encode(texto)) {
    crc ^= byte << 8;
    for (let bit = 0; bit < 8; bit++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xFFFF : (crc << 1) & 0xFFFF;
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

export function brCode({ chave, nome, cidade, identificador }) {
  const corpo = campo('00', '01')
    + campo('26', campo('00', 'br.gov.bcb.pix') + campo('01', chave))
    + campo('52', '0000') + campo('53', '986') + campo('58', 'BR')
    + campo('59', ascii(nome, 25)) + campo('60', ascii(cidade, 15))
    + campo('62', campo('05', ascii(identificador, 25).replace(/[^A-Z0-9]/g, '') || '***'))
    + '6304';
  return corpo + crc16(corpo);
}
