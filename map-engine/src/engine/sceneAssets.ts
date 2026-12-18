/**
 * En la red local el servidor de desarrollo traduce las URL de Storage en las
 * respuestas HTTP. Realtime entrega la fila original, con el loopback del host.
 * Ambos caminos deben producir la misma clave de textura para la misma foto.
 */
export function sceneAssetUrl(localApi?: string | null): (value: string | null) => string | null {
  if (!localApi) return value => value;
  const { origin, protocol, port } = new URL(localApi);
  const suffix = (port ? ':' + port : '') + '/storage/';
  const aliases = ['127.0.0.1', 'localhost', '[::1]'].map(host => protocol + '//' + host + suffix);
  return value => {
    if (!value) return value;
    const prefix = aliases.find(base => value.startsWith(base));
    return prefix ? origin + '/storage/' + value.slice(prefix.length) : value;
  };
}
